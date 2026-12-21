import React, { useState, useMemo } from 'react';
import {
  Armchair,
  CheckCircle2,
  AlertCircle,
  Wallet,
  QrCode,
  MapPin,
  Clock,
  Bus,
  Shield,
  X,
  ChevronRight,
  Plus,
  Ticket,
  Navigation,
  User,
  Sparkles,
} from 'lucide-react';
import { calculateRouteDistanceKm, calculateFare } from '../utils/geoUtils.js';
import { api } from '../services/api.js';

const ZONES = [
  { id: 'Front', subLabel: 'Near the driver', total: 10 },
  { id: 'Middle', subLabel: 'Center of the bus', total: 12 },
  { id: 'Back', subLabel: 'Rear door', total: 10 },
];

const CROWD_STYLE = {
  Low: { color: 'var(--tm-teal)', bg: 'var(--tm-teal-soft)' },
  Medium: { color: 'var(--tm-amber)', bg: 'var(--tm-amber-soft)' },
  High: { color: 'var(--tm-danger)', bg: 'var(--tm-danger-soft)' },
};

function crowdLevel(free, total) {
  const ratio = free / total;
  if (ratio >= 0.5) return 'Low';
  if (ratio >= 0.2) return 'Medium';
  return 'High';
}

/**
 * Simple Front / Middle / Back seat availability for any route (mock, deterministic per route)
 */
function generateZones(routeKey = 'default') {
  let seed = 0;
  for (let i = 0; i < routeKey.length; i++) {
    seed = (seed * 31 + routeKey.charCodeAt(i)) % 10007;
  }
  return ZONES.map((z) => {
    seed = (seed * 16807 + 7) % 2147483647;
    const occupied = Math.min(z.total, Math.floor(z.total * (0.3 + (seed % 65) / 100)));
    const free = z.total - occupied;
    return { ...z, free, level: crowdLevel(free, z.total) };
  });
}

export default function BusSeatLayoutModal({
  route,
  walletBalance = 0,
  userName = 'Commuter',
  onClose,
  onOpenWalletTopUp,
  onTicketBooked,
  onToast,
}) {
  const [zones, setZones] = useState(() => generateZones(route?.key || route?.mode || 'wbtc'));
  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [isBooking, setIsBooking] = useState(false);
  const [confirmedTicket, setConfirmedTicket] = useState(null);

  // Calculate distance & fare
  const distanceKm = useMemo(() => {
    if (route?.pathCoordinates && route.pathCoordinates.length > 1) {
      return calculateRouteDistanceKm(route.pathCoordinates);
    }
    const stopCount = route?.stops?.length || 4;
    return Math.max(3.0, Number((stopCount * 2.2).toFixed(1)));
  }, [route]);

  const isAC = Boolean(
    route?.tag?.toLowerCase().includes('ac') ||
    route?.mode?.toLowerCase().includes('ac') ||
    route?.isAC
  );

  const baseFare = useMemo(() => {
    return calculateFare(distanceKm, 'bus', isAC);
  }, [distanceKm, isAC]);

  const selectedZone = zones.find((z) => z.id === selectedZoneId);
  const totalFare = baseFare;

  const availableCount = zones.reduce((sum, z) => sum + z.free, 0);

  const priority = { Low: 0, Medium: 1, High: 2 };
  const recommended = zones
    .filter((z) => z.free > 0)
    .reduce((best, z) => (!best || priority[z.level] < priority[best.level] || (z.level === best.level && z.free > best.free) ? z : best), null);

  const handleZoneClick = (zone) => {
    if (zone.free === 0) {
      if (onToast) onToast(`${zone.id} section is full.`);
      return;
    }
    setSelectedZoneId(selectedZoneId === zone.id ? null : zone.id);
  };

  const handleBookTicket = async () => {
    if (!selectedZone) {
      if (onToast) onToast('Please pick a section first');
      return;
    }

    if (walletBalance < totalFare) {
      if (onToast) onToast(`Insufficient wallet balance. Please top up ₹${(totalFare - walletBalance).toFixed(0)}`);
      if (onOpenWalletTopUp) onOpenWalletTopUp(totalFare);
      return;
    }

    setIsBooking(true);
    try {
      const res = await api.wallet.payTicket({
        amount: totalFare,
        routeLabel: route?.mode || `WBTC Route ${route?.routeNo || 'City Bus'}`,
        seatNumber: selectedZone.id,
        distanceKm,
      });

      if (res && res.success) {
        // One seat fewer in that section
        setZones((prev) =>
          prev.map((z) =>
            z.id === selectedZone.id ? { ...z, free: z.free - 1, level: crowdLevel(z.free - 1, z.total) } : z
          )
        );

        const ticketData = {
          ticketId: res.ticket?.ticketId || `TM-WBTC-${Math.floor(100000 + Math.random() * 900000)}`,
          routeLabel: route?.mode || `WBTC Bus ${route?.routeNo || 'Line'}`,
          origin: route?.stops?.[0] || route?.origin || 'Boarding Point',
          destination: route?.stops?.[route?.stops?.length - 1] || route?.destination || 'Destination',
          seatNumber: selectedZone.id,
          seatType: `${selectedZone.id} section`,
          farePaid: totalFare,
          distanceKm,
          bookingTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          qrData: `TICKET:${res.ticket?.ticketId || 'WBTC'}|SECTION:${selectedZone.id}|FARE:${totalFare}|DATE:${new Date().toISOString()}`,
        };

        setConfirmedTicket(ticketData);
        if (onTicketBooked) onTicketBooked(res.balance, ticketData);
        if (onToast) onToast(`Seat booked in the ${selectedZone.id} section!`);
      }
    } catch (err) {
      if (onToast) onToast(err.message || 'Ticket booking failed');
    } finally {
      setIsBooking(false);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm tm-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget && !confirmedTicket) onClose();
      }}
    >
      <div
        className="w-full max-h-[92vh] flex flex-col rounded-t-3xl overflow-hidden tm-card shadow-2xl"
        style={{ borderTop: '1px solid var(--tm-border)', background: 'var(--tm-card)' }}
      >
        {/* Header Bar */}
        <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b" style={{ borderColor: 'var(--tm-border)' }}>
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'var(--tm-accent-soft)' }}
            >
              <Bus size={17} style={{ color: 'var(--tm-accent)' }} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold truncate max-w-[200px]" style={{ color: 'var(--tm-heading)' }}>
                  {route?.mode || 'WBTC City Express'}
                </h2>
                {isAC && (
                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                    AC
                  </span>
                )}
              </div>
              <p className="text-[11px] flex items-center gap-1" style={{ color: 'var(--tm-muted)' }}>
                <MapPin size={10} />
                <span>{distanceKm} km trip</span>
                <span>•</span>
                <span className="text-emerald-400 font-medium">{availableCount} seats left</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center tm-card-alt text-gray-400 hover:text-white transition"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        {confirmedTicket ? (
          /* Confirmed Boarding Pass View */
          <div className="p-6 flex flex-col items-center text-center overflow-y-auto">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center mb-3"
              style={{ background: 'var(--tm-teal-soft)', border: '1px solid var(--tm-teal-border)' }}
            >
              <CheckCircle2 size={24} style={{ color: 'var(--tm-teal)' }} />
            </div>
            <h3 className="text-base font-bold" style={{ color: 'var(--tm-heading)' }}>
              Ticket Confirmed & Paid!
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--tm-muted)' }}>
              Show this digital boarding QR pass to the bus conductor
            </p>

            {/* Ticket Card */}
            <div
              className="w-full mt-4 rounded-2xl p-4 text-left border relative"
              style={{ background: 'var(--tm-card-alt)', borderColor: 'var(--tm-accent-border)' }}
            >
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--tm-border)' }}>
                <div>
                  <span className="text-[10px] uppercase font-mono tracking-wider" style={{ color: 'var(--tm-accent)' }}>
                    {confirmedTicket.ticketId}
                  </span>
                  <p className="text-sm font-bold text-white mt-0.5">{confirmedTicket.routeLabel}</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400">SECTION</span>
                  <p className="text-lg font-mono font-bold text-emerald-400">{confirmedTicket.seatNumber}</p>
                </div>
              </div>

              <div className="py-3 grid grid-cols-2 gap-2 text-xs border-b" style={{ borderColor: 'var(--tm-border)' }}>
                <div>
                  <span className="text-[10px] text-gray-400">PASSENGER</span>
                  <p className="font-medium text-gray-200 truncate">{userName || 'Commuter'}</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400">SEAT IN</span>
                  <p className="font-medium text-gray-200">{confirmedTicket.seatType}</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400">TRIP DISTANCE</span>
                  <p className="font-medium text-gray-200">{confirmedTicket.distanceKm} km</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-400">FARE DEDUCTED</span>
                  <p className="font-bold text-amber-400 font-mono">₹{confirmedTicket.farePaid}.00</p>
                </div>
              </div>

              {/* QR Code Container */}
              <div className="pt-4 flex flex-col items-center justify-center">
                <div className="p-3 bg-white rounded-xl shadow-inner flex items-center justify-center">
                  <QrCode size={110} className="text-slate-900" />
                </div>
                <p className="text-[10px] text-gray-400 mt-2 font-mono">Tap on conductor validation terminal</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full mt-5 py-3 rounded-xl text-sm font-semibold transition"
              style={{ background: 'var(--tm-accent)', color: 'var(--tm-on-accent)' }}
            >
              Back to Live Bus Tracking
            </button>
          </div>
        ) : (
          /* Interactive Seat Layout View */
          <div className="flex-1 p-5 overflow-y-auto flex flex-col gap-4">
            {/* Front / Middle / Back sections */}
            <div className="flex flex-col gap-2.5">
              <p className="text-[10px] font-mono uppercase tracking-wider text-center" style={{ color: 'var(--tm-muted)' }}>
                ▲ Front of bus
              </p>
              {zones.map((z) => {
                const tone = CROWD_STYLE[z.level] || CROWD_STYLE.Medium;
                const isFull = z.free === 0;
                const isSelected = selectedZoneId === z.id;
                const isBest = recommended?.id === z.id;
                return (
                  <button
                    key={z.id}
                    onClick={() => handleZoneClick(z)}
                    disabled={isFull}
                    className={`relative rounded-xl p-3.5 flex items-center gap-3 text-left transition ${isFull ? 'opacity-45 cursor-not-allowed' : ''}`}
                    style={{
                      background: tone.bg,
                      border: isSelected
                        ? '2px solid var(--tm-accent)'
                        : `1px solid ${isBest ? 'var(--tm-teal-border)' : 'var(--tm-border)'}`,
                    }}
                  >
                    {isBest && !isSelected && (
                      <span
                        className="absolute -top-2 right-3 text-[9px] px-1.5 py-0.5 rounded-full font-medium"
                        style={{ background: 'var(--tm-teal)', color: 'var(--tm-on-accent)' }}
                      >
                        Best pick
                      </span>
                    )}
                    <Armchair size={20} style={{ color: tone.color }} className="shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold" style={{ color: 'var(--tm-heading)' }}>{z.id}</p>
                      <p className="text-[10px]" style={{ color: 'var(--tm-muted)' }}>{z.subLabel}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-semibold" style={{ color: tone.color }}>
                        {isFull ? 'Full' : `${z.free} seats left`}
                      </p>
                      <p className="text-[10px]" style={{ color: 'var(--tm-muted)' }}>{z.level} crowd</p>
                    </div>
                    {isSelected && <CheckCircle2 size={16} style={{ color: 'var(--tm-accent)' }} className="shrink-0" />}
                  </button>
                );
              })}
              <p className="text-[10px] font-mono uppercase tracking-wider text-center" style={{ color: 'var(--tm-muted)' }}>
                ▼ Back of bus
              </p>
            </div>

            {/* Selection & Fare Breakdown */}
            <div
              className="rounded-2xl p-4 border flex flex-col gap-3"
              style={{ background: 'var(--tm-card-alt)', borderColor: 'var(--tm-border)' }}
            >
              {selectedZone ? (
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-white">{selectedZone.id} section</span>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {distanceKm} km trip • {route?.stops?.[0] || 'Origin'} → {route?.stops?.[route?.stops?.length - 1] || 'Destination'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-gray-400">Fare</span>
                    <p className="text-lg font-bold font-mono text-amber-400">₹{totalFare}</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2">
                  <p className="text-xs text-gray-300 font-medium">Pick Front, Middle or Back</p>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Fare for {distanceKm} km: ₹{baseFare}
                  </p>
                </div>
              )}

              {/* Commuter Wallet Bar */}
              <div
                className="p-3 rounded-xl flex items-center justify-between border"
                style={{
                  background: walletBalance < totalFare && selectedZone ? 'rgba(239, 68, 68, 0.1)' : 'rgba(30, 41, 59, 0.6)',
                  borderColor: walletBalance < totalFare && selectedZone ? 'rgba(239, 68, 68, 0.3)' : 'var(--tm-border)',
                }}
              >
                <div className="flex items-center gap-2">
                  <Wallet size={15} className={walletBalance > 0 ? 'text-emerald-400' : 'text-gray-400'} />
                  <div>
                    <p className="text-[10px] text-gray-400">Commuter Wallet Balance</p>
                    <p className="text-xs font-bold font-mono text-white">
                      ₹{Number(walletBalance).toFixed(2)}
                      {walletBalance === 0 && <span className="text-[10px] text-amber-400 ml-1.5 font-normal">(Needs Top-Up)</span>}
                    </p>
                  </div>
                </div>

                {walletBalance < totalFare && selectedZone ? (
                  <button
                    onClick={() => {
                      if (onOpenWalletTopUp) onOpenWalletTopUp(totalFare);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 text-sky-300 bg-sky-500/20 hover:bg-sky-500/30 transition border border-sky-500/30"
                  >
                    <Plus size={12} />
                    Top Up
                  </button>
                ) : (
                  <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 size={11} /> Ready to Pay
                  </span>
                )}
              </div>

              {/* Action Button */}
              {selectedZone ? (
                walletBalance >= totalFare ? (
                  <button
                    onClick={handleBookTicket}
                    disabled={isBooking}
                    className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition"
                    style={{ background: 'var(--tm-accent)', color: 'var(--tm-on-accent)' }}
                  >
                    {isBooking ? (
                      'Booking & Generating Ticket...'
                    ) : (
                      <>
                        <Ticket size={15} />
                        Pay ₹{totalFare} & Book ({selectedZone.id})
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (onOpenWalletTopUp) onOpenWalletTopUp(totalFare);
                    }}
                    className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:brightness-105 transition"
                  >
                    <Plus size={15} />
                    Add Money (₹{(totalFare - walletBalance).toFixed(0)}) & Book Seat
                  </button>
                )
              ) : (
                <button
                  disabled
                  className="w-full py-3 rounded-xl text-sm font-medium opacity-50 cursor-not-allowed tm-card-alt text-gray-400"
                >
                  Pick a Section to Book
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
