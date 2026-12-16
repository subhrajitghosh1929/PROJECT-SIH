import React, { useEffect, useState } from "react";
import { X, Play, CheckCircle2, Download, Trash2, Clock, Users, Bus } from "lucide-react";
import { api } from "../services/api.js";

const CROWD_LEVELS = ["Low", "Medium", "High"];

export default function FieldTripLoggerModal({ userCoords, onClose, onToast }) {
  const [routeNo, setRouteNo] = useState("215");
  const [stops, setStops] = useState([]);
  const [fromStop, setFromStop] = useState("Karunamoyee");
  const [toStop, setToStop] = useState("Ultadanga");
  const [crowd, setCrowd] = useState("Medium");
  const [manualMinutes, setManualMinutes] = useState("");
  const [timerStartMs, setTimerStartMs] = useState(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadLogs = async () => {
    try {
      const res = await api.tripLogs.list();
      setLogs(res.logs || []);
    } catch {
      // ignore if offline
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  useEffect(() => {
    if (!timerStartMs) return;
    const id = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - timerStartMs) / 1000));
    }, 500);
    return () => clearInterval(id);
  }, [timerStartMs]);

  const handleLoadRouteStops = async () => {
    if (!routeNo.trim()) return;
    try {
      const res = await api.routes.getWbtcRouteDetails(routeNo.trim());
      const routeStops = res.route?.stops || [];
      if (routeStops.length >= 2) {
        setStops(routeStops);
        setFromStop(routeStops[0]);
        setToStop(routeStops[1]);
        onToast?.(`Loaded ${routeStops.length} stops for Route ${res.route.routeNo}`);
      } else {
        onToast?.("Route found, but has fewer than 2 stops");
      }
    } catch {
      setStops([]);
      onToast?.(`Route ${routeNo} not in WBTC cache — enter stops manually`);
    }
  };

  const advanceStops = () => {
    if (stops.length < 2) return;
    const idx = stops.findIndex((s) => s.toLowerCase() === toStop.toLowerCase());
    if (idx !== -1 && idx + 1 < stops.length) {
      setFromStop(stops[idx]);
      setToStop(stops[idx + 1]);
    }
  };

  const handleSaveSegment = async (useTimer = true) => {
    const minutes = useTimer
      ? Math.max(0.5, Math.round((elapsedSec / 60) * 10) / 10)
      : Number(manualMinutes);

    if (!routeNo.trim() || !fromStop.trim() || !toStop.trim() || !Number.isFinite(minutes) || minutes <= 0) {
      onToast?.("Enter route, stops, and valid travel time");
      return;
    }

    const now = new Date();
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    setLoading(true);
    try {
      await api.tripLogs.create({
        date: now.toISOString().slice(0, 10),
        day: days[now.getDay()],
        time_slot: `${String(now.getHours()).padStart(2, "0")}:00`,
        route_no: routeNo.trim(),
        from_stop: fromStop.trim(),
        to_stop: toStop.trim(),
        travel_time: minutes,
        crowd,
        lat: userCoords?.lat ?? null,
        lng: userCoords?.lng ?? null,
      });

      onToast?.(`Logged ${fromStop} → ${toStop} (${minutes} min, ${crowd})`);
      setManualMinutes("");
      if (useTimer) {
        setTimerStartMs(Date.now());
        setElapsedSec(0);
      }
      advanceStops();
      await loadLogs();
    } catch (err) {
      onToast?.(err.message || "Failed to save trip log");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.tripLogs.remove(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
    } catch {
      onToast?.("Failed to delete log");
    }
  };

  const formatTimer = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-3"
      style={{ background: "rgba(6,6,8,0.75)" }}
    >
      <div
        className="tm-card rounded-3xl w-full max-w-[410px] max-h-[88vh] flex flex-col overflow-hidden"
        style={{ border: "1px solid var(--tm-accent-border)" }}
      >
        <div className="px-5 pt-5 pb-3 flex items-center justify-between" style={{ borderBottom: "1px solid var(--tm-border)" }}>
          <div>
            <p className="text-[10px] tm-mono" style={{ color: "var(--tm-accent)" }}>
              ON-FIELD DATA COLLECTION
            </p>
            <h2 className="tm-display text-lg font-semibold">Trip Timing Logger</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full tm-card-alt flex items-center justify-center"
            aria-label="Close logger"
          >
            <X size={16} style={{ color: "var(--tm-heading)" }} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-4">
          {/* Route selector */}
          <div className="flex gap-2">
            <div className="tm-card-alt rounded-xl px-3 py-2 flex items-center gap-2 flex-1">
              <Bus size={15} style={{ color: "var(--tm-accent)" }} />
              <input
                value={routeNo}
                onChange={(e) => setRouteNo(e.target.value)}
                placeholder="Route no (e.g. 215)"
                className="tm-input bg-transparent outline-none text-sm w-full"
                style={{ color: "var(--tm-heading)" }}
              />
            </div>
            <button
              onClick={handleLoadRouteStops}
              className="px-3 py-2 rounded-xl text-xs font-medium"
              style={{ background: "var(--tm-accent-soft)", color: "var(--tm-accent)", border: "1px solid var(--tm-accent-border)" }}
            >
              Load Stops
            </button>
          </div>

          {/* From / To stops */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] block mb-1" style={{ color: "var(--tm-muted)" }}>
                From Stop
              </label>
              {stops.length > 0 ? (
                <select
                  value={fromStop}
                  onChange={(e) => setFromStop(e.target.value)}
                  className="w-full tm-card-alt rounded-xl px-2.5 py-2 text-xs outline-none"
                  style={{ color: "var(--tm-heading)" }}
                >
                  {stops.map((s) => (
                    <option key={`from-${s}`} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={fromStop}
                  onChange={(e) => setFromStop(e.target.value)}
                  className="w-full tm-card-alt rounded-xl px-2.5 py-2 text-xs outline-none"
                  style={{ color: "var(--tm-heading)" }}
                />
              )}
            </div>
            <div>
              <label className="text-[10px] block mb-1" style={{ color: "var(--tm-muted)" }}>
                To Stop
              </label>
              {stops.length > 0 ? (
                <select
                  value={toStop}
                  onChange={(e) => setToStop(e.target.value)}
                  className="w-full tm-card-alt rounded-xl px-2.5 py-2 text-xs outline-none"
                  style={{ color: "var(--tm-heading)" }}
                >
                  {stops.map((s) => (
                    <option key={`to-${s}`} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={toStop}
                  onChange={(e) => setToStop(e.target.value)}
                  className="w-full tm-card-alt rounded-xl px-2.5 py-2 text-xs outline-none"
                  style={{ color: "var(--tm-heading)" }}
                />
              )}
            </div>
          </div>

          {/* Crowd selector */}
          <div>
            <p className="text-[10px] mb-1.5 flex items-center gap-1" style={{ color: "var(--tm-muted)" }}>
              <Users size={11} /> Crowd Level
            </p>
            <div className="grid grid-cols-3 gap-2">
              {CROWD_LEVELS.map((level) => {
                const active = crowd === level;
                return (
                  <button
                    key={level}
                    onClick={() => setCrowd(level)}
                    className="py-2 rounded-xl text-xs font-medium"
                    style={{
                      background: active ? "var(--tm-accent)" : "var(--tm-card-alt)",
                      color: active ? "var(--tm-on-accent)" : "var(--tm-body)",
                      border: `1px solid ${active ? "transparent" : "var(--tm-border)"}`,
                    }}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1-Tap Live Timer */}
          <div className="tm-card-alt rounded-2xl p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] flex items-center gap-1" style={{ color: "var(--tm-muted)" }}>
                <Clock size={11} /> Live Segment Timer
              </p>
              <p className="tm-mono text-2xl font-semibold mt-0.5" style={{ color: "var(--tm-heading)" }}>
                {formatTimer(elapsedSec)}
              </p>
            </div>
            {!timerStartMs ? (
              <button
                onClick={() => {
                  setTimerStartMs(Date.now());
                  setElapsedSec(0);
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5"
                style={{ background: "var(--tm-accent)", color: "var(--tm-on-accent)" }}
              >
                <Play size={13} /> Start Ride
              </button>
            ) : (
              <button
                disabled={loading}
                onClick={() => handleSaveSegment(true)}
                className="px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-1.5"
                style={{ background: "var(--tm-teal)", color: "var(--tm-on-accent)" }}
              >
                <CheckCircle2 size={13} /> Arrived &amp; Next
              </button>
            )}
          </div>

          {/* Manual entry */}
          <div className="flex gap-2">
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={manualMinutes}
              onChange={(e) => setManualMinutes(e.target.value)}
              placeholder="Or enter travel time (min)"
              className="flex-1 tm-card-alt rounded-xl px-3 py-2 text-xs outline-none"
              style={{ color: "var(--tm-heading)" }}
            />
            <button
              disabled={loading || !manualMinutes}
              onClick={() => handleSaveSegment(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium"
              style={{
                background: "var(--tm-card-alt)",
                color: "var(--tm-heading)",
                border: "1px solid var(--tm-border)",
                opacity: manualMinutes ? 1 : 0.5,
              }}
            >
              Log Manual
            </button>
          </div>

          {/* Export + Recent Logs */}
          <div className="pt-2" style={{ borderTop: "1px solid var(--tm-border)" }}>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium" style={{ color: "var(--tm-heading)" }}>
                Recorded Segments ({logs.length})
              </p>
              <a
                href={api.tripLogs.exportCsvUrl()}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg"
                style={{ background: "var(--tm-teal-soft)", color: "var(--tm-teal)" }}
              >
                <Download size={12} /> Export CSV
              </a>
            </div>

            <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
              {logs.length === 0 ? (
                <p className="text-[11px] text-center py-3" style={{ color: "var(--tm-muted)" }}>
                  No field logs yet. Start a ride or log a segment above.
                </p>
              ) : (
                logs.slice(0, 15).map((log) => (
                  <div
                    key={log.id}
                    className="tm-card-alt rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium" style={{ color: "var(--tm-heading)" }}>
                        R{log.route_no}: {log.from_stop} → {log.to_stop}
                      </p>
                      <p className="text-[10px]" style={{ color: "var(--tm-muted)" }}>
                        {log.date} ({log.day} {log.time_slot}) · {log.travel_time} min · {log.crowd}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(log.id)}
                      className="p-1 rounded hover:opacity-80 shrink-0"
                      style={{ color: "var(--tm-muted)" }}
                      aria-label="Delete log"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
