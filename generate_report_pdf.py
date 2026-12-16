import os
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, PageBreak
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        
        # Page 1 is Cover / Top Sheet: Border decoration
        if self._pageNumber == 1:
            self.setStrokeColor(colors.HexColor("#1E3A8A"))
            self.setLineWidth(1.5)
            self.rect(36, 36, letter[0] - 72, letter[1] - 72)
            self.setStrokeColor(colors.HexColor("#94A3B8"))
            self.setLineWidth(0.5)
            self.rect(40, 40, letter[0] - 80, letter[1] - 80)
        else:
            # Header on pages 2+
            self.setFont("Helvetica", 8)
            self.setFillColor(colors.HexColor("#64748B"))
            self.drawString(54, letter[1] - 36, "TransitMate - Project Report | Institute of Engineering & Management, Kolkata")
            self.setStrokeColor(colors.HexColor("#E2E8F0"))
            self.setLineWidth(0.5)
            self.line(54, letter[1] - 42, letter[0] - 54, letter[1] - 42)
            
            # Footer on pages 2+
            self.line(54, 45, letter[0] - 54, 45)
            self.drawString(54, 32, "Department of Computer Science & Engineering | 3rd Semester, B.Tech")
            page_text = f"Page {self._pageNumber} of {page_count}"
            self.drawRightString(letter[0] - 54, 32, page_text)
            
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()
    
    # Custom styles
    cover_inst_title = ParagraphStyle(
        'CoverInstTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=23,
        alignment=1, # Center
        textColor=colors.HexColor("#1E3A8A")
    )
    
    cover_dept_title = ParagraphStyle(
        'CoverDeptTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=18,
        alignment=1, # Center
        textColor=colors.HexColor("#1E293B")
    )

    cover_sem_title = ParagraphStyle(
        'CoverSemTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11.5,
        leading=16,
        alignment=1, # Center
        textColor=colors.HexColor("#475569")
    )

    h1_style = ParagraphStyle(
        'Heading1Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=14,
        spaceAfter=6
    )

    h2_style = ParagraphStyle(
        'Heading2Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=8,
        spaceAfter=4
    )

    body_style = ParagraphStyle(
        'BodyCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13.5,
        textColor=colors.HexColor("#334155"),
        spaceAfter=5
    )

    bullet_style = ParagraphStyle(
        'BulletCustom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=13.5,
        textColor=colors.HexColor("#334155"),
        leftIndent=15,
        spaceAfter=3
    )

    cell_header_style = ParagraphStyle(
        'CellHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=11.5,
        textColor=colors.white,
        alignment=0
    )

    cell_body_style = ParagraphStyle(
        'CellBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1E293B")
    )

    cell_body_bold = ParagraphStyle(
        'CellBodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#0F172A")
    )

    cover_label_style = ParagraphStyle(
        'CoverLabel',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#1E3A8A")
    )

    cover_val_style = ParagraphStyle(
        'CoverVal',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#0F172A")
    )

    story = []

    # =========================================================================
    # PAGE 1: EXCLUSIVE TOP SHEET / COVER PAGE
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("INSTITUTE OF ENGINEERING &amp; MANAGEMENT, KOLKATA", cover_inst_title))
    story.append(Spacer(1, 8))
    story.append(Paragraph("DEPARTMENT OF COMPUTER SCIENCE &amp; ENGINEERING", cover_dept_title))
    story.append(Spacer(1, 4))
    story.append(Paragraph("3RD SEMESTER, B.TECH", cover_sem_title))
    story.append(Spacer(1, 14))
    story.append(HRFlowable(width="90%", thickness=2, color=colors.HexColor("#1E3A8A"), spaceAfter=18))

    # Project Title Banner Box
    title_banner_text = Paragraph(
        "<font size='10' color='#64748B'><b>PROJECT REPORT</b></font><br/><br/>"
        "<font size='13' color='#1E3A8A'><b>TRANSITMATE: INTELLIGENT REAL-TIME PUBLIC TRANSIT TRACKING, "
        "MULTI-MODAL ROUTE OPTIMIZATION &amp; CROWD TELEMETRY SYSTEM USING GRAPH ALGORITHMS</b></font>",
        ParagraphStyle('BannerText', parent=styles['Normal'], alignment=1, leading=18, textColor=colors.HexColor("#0F172A"))
    )
    title_table = Table([[title_banner_text]], colWidths=[480])
    title_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 1.2, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 16),
        ('BOTTOMPADDING', (0,0), (-1,-1), 16),
        ('LEFTPADDING', (0,0), (-1,-1), 16),
        ('RIGHTPADDING', (0,0), (-1,-1), 16),
    ]))
    story.append(title_table)
    story.append(Spacer(1, 24))

    # Student Details Section Heading
    story.append(Paragraph("<b>STUDENT DETAILS &amp; SUBMISSION</b>", 
                           ParagraphStyle('SecHeading', parent=styles['Normal'], fontSize=11, fontName='Helvetica-Bold', textColor=colors.HexColor("#1E3A8A"), alignment=1)))
    story.append(Spacer(1, 10))

    # Student Details Table (Clean & Spacious)
    cover_data = [
        [Paragraph("Student Name", cover_label_style), Paragraph(":&nbsp;&nbsp;<b>Subhrajit Ghosh</b>", cover_val_style)],
        [Paragraph("Enrollment Number", cover_label_style), Paragraph(":&nbsp;&nbsp;12025052002510", cover_val_style)],
        [Paragraph("Roll Number", cover_label_style), Paragraph(":&nbsp;&nbsp;491", cover_val_style)],
        [Paragraph("Section", cover_label_style), Paragraph(":&nbsp;&nbsp;G", cover_val_style)],
        [Paragraph("Semester &amp; Stream", cover_label_style), Paragraph(":&nbsp;&nbsp;3rd Semester, B.Tech", cover_val_style)],
        [Paragraph("Department", cover_label_style), Paragraph(":&nbsp;&nbsp;Department of Computer Science &amp; Engineering", cover_val_style)],
        [Paragraph("Academic Year", cover_label_style), Paragraph(":&nbsp;&nbsp;2025 – 2029", cover_val_style)],
        [Paragraph("Date of Submission", cover_label_style), Paragraph(":&nbsp;&nbsp;________________________", cover_val_style)],
        [Paragraph("Supervisor / Faculty In-Charge", cover_label_style), Paragraph(":&nbsp;&nbsp;________________________", cover_val_style)],
    ]

    cover_table = Table(cover_data, colWidths=[180, 300])
    cover_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.white),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#F1F5F9")),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F8FAFC")),
    ]))
    story.append(cover_table)

    # Force PageBreak to strictly start Introduction on Page 2
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2+: REPORT BODY (INTRODUCTION, LITERATURE SURVEY, METHODOLOGY, ETC.)
    # =========================================================================
    
    # 2. INTRODUCTION
    story.append(Paragraph("2. INTRODUCTION OF THE PROJECT TOPIC", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#CBD5E1"), spaceAfter=6))
    
    story.append(Paragraph("2.1 Background of Urban Transit Challenges", h2_style))
    story.append(Paragraph(
        "Public transit systems form the primary lifeline of high-density metropolitan areas like Kolkata. Millions of students, office commuters, and citizens depend daily on buses operated by the West Bengal Transport Corporation (WBTC), private mini-buses, and the Kolkata Metro rail network. Despite their extensive reach, commuters face severe daily hurdles:",
        body_style
    ))
    story.append(Paragraph("• <b>Unpredictable Arrival Schedules:</b> Due to mixed traffic conditions and road bottlenecks, printed schedules and static timetable charts are rarely adhered to, resulting in unpredictable and prolonged wait times.", bullet_style))
    story.append(Paragraph("• <b>Disjointed Multi-Modal Travel:</b> Commuters traveling across transit modes (e.g., taking a bus from Salt Lake Sector V and transferring to the Kolkata Metro) lack a unified system that calculates combined shortest paths and synchronized transfer times.", bullet_style))
    story.append(Paragraph("• <b>Lack of Dynamic Telemetry:</b> Passengers waiting at bus stops typically have no reliable way to verify whether an approaching vehicle has already passed, is stuck in traffic, or is on schedule.", bullet_style))
    story.append(Paragraph("• <b>Severe Compartment Overcrowding:</b> Passengers frequently board already overcrowded coaches or front sections of buses, while rear sections or adjacent metro coaches remain comparatively less occupied.", bullet_style))

    story.append(Paragraph("2.2 Project Vision &amp; Overview: TransitMate", h2_style))
    story.append(Paragraph(
        "<b>TransitMate</b> is an integrated web-based smart transit navigation and tracking system. It models the metropolitan transport network using graph data structures and processes real-time vehicle telemetry to provide:",
        body_style
    ))
    story.append(Paragraph("• <b>Optimal Route Discovery:</b> Fast, multi-criteria route recommendations combining buses and metro lines.", bullet_style))
    story.append(Paragraph("• <b>Live Vehicle Telemetry:</b> Dynamic vehicle positioning, accurate remaining stop counts, and live Estimated Time of Arrival (ETA).", bullet_style))
    story.append(Paragraph("• <b>Coach-Wise Crowd Guidance:</b> Visual section-by-section crowd occupancy analytics that recommend the best platform gate or vehicle section for comfortable boarding.", bullet_style))

    story.append(Paragraph("2.3 Key Objectives", h2_style))
    story.append(Paragraph("• <b>Graph-Based Transit Modeling:</b> Represent road intersections, bus stands, and metro platforms as a weighted directed graph to execute shortest path algorithms.", bullet_style))
    story.append(Paragraph("• <b>Low-Cost Real-Time Ingestion:</b> Enable dynamic GPS updates from driver smartphones or vehicle IoT nodes via lightweight HTTP/WebSocket endpoints without requiring expensive proprietary telematics hardware.", bullet_style))
    story.append(Paragraph("• <b>Passenger Optimization:</b> Provide commuters with live ETA, upcoming stop alerts, and coach density ratings to distribute station and vehicle load evenly.", bullet_style))

    story.append(Spacer(1, 10))

    # Force Literature Survey to start cleanly on the next page
    story.append(PageBreak())

    # 3. LITERATURE SURVEY
    story.append(Paragraph("3. LITERATURE SURVEY", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#CBD5E1"), spaceAfter=6))
    story.append(Paragraph(
        "A detailed study of existing transit systems, research papers, and commercial solutions was conducted to analyze existing capabilities and identify clear technical gaps.",
        body_style
    ))

    lit_data = [
        [
            Paragraph("<b>No.</b>", cell_header_style),
            Paragraph("<b>System / Study Reference</b>", cell_header_style),
            Paragraph("<b>Core Features &amp; Mechanism</b>", cell_header_style),
            Paragraph("<b>Limitations &amp; Research Gaps</b>", cell_header_style)
        ],
        [
            Paragraph("1", cell_body_bold),
            Paragraph("<b>Intelligent Bus Transportation Systems (IBTS)</b><br/><i>Survey Reference</i> [1]", cell_body_style),
            Paragraph("Automated Vehicle Location (AVL), GPS/GSM transceiver nodes, dynamic arrival displays.", cell_body_style),
            Paragraph("Requires dedicated costly on-board hardware; lacks localized crowd balancing or multi-modal metro-bus graph routing.", cell_body_style)
        ],
        [
            Paragraph("2", cell_body_bold),
            Paragraph("<b>Static Timetable Systems</b><br/>(WBTC &amp; Public Schedules)", cell_body_style),
            Paragraph("Fixed paper and digital timetable listings specifying departure frequencies from depots.", cell_body_style),
            Paragraph("Static and non-reactive; fails during traffic jams, weather disruptions, or mechanical breakdowns.", cell_body_style)
        ],
        [
            Paragraph("3", cell_body_bold),
            Paragraph("<b>Google Maps Transit Routing</b><br/>(GTFS Specifications) [3]", cell_body_style),
            Paragraph("Multi-modal path computation using General Transit Feed Specification schedules.", cell_body_style),
            Paragraph("Tuned for scheduled transit; lacks coach-wise crowd insights and has sparse live tracking for local private buses.", cell_body_style)
        ],
        [
            Paragraph("4", cell_body_bold),
            Paragraph("<b>Regional State Apps</b><br/>(e.g., Pathadisha)", cell_body_style),
            Paragraph("GPS tracking for select state-operated corridors in Kolkata using on-board devices.", cell_body_style),
            Paragraph("Frequent peak-hour server timeouts, monolithic architecture, and lack of coach-wise crowd guidance.", cell_body_style)
        ],
        [
            Paragraph("5", cell_body_bold),
            Paragraph("<b>RAPTOR Algorithm</b><br/>(Delling et al.) [2]", cell_body_style),
            Paragraph("Round-Based Public Transit Routing computing Pareto-optimal journeys without priority queues.", cell_body_style),
            Paragraph("Memory-intensive; computationally rigid when handling continuous dynamic GPS updates and live traffic delays.", cell_body_style)
        ],
    ]

    lit_table = Table(lit_data, colWidths=[24, 150, 160, 170])
    lit_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
    ]))
    story.append(lit_table)
    story.append(Spacer(1, 8))

    story.append(Paragraph("3.1 Gap Analysis &amp; Problem Formulation", h2_style))
    story.append(Paragraph(
        "Research on <b>Intelligent Bus Transportation Systems</b> demonstrates that real-time positioning and accurate ETA prediction drastically enhance commuter satisfaction and public transit adoption. However, conventional implementations require proprietary on-board telematics boxes costing thousands of rupees per vehicle. <b>TransitMate bridges this gap</b> by utilizing drivers' mobile devices for crowd-sourced GPS ingestion, combining classical graph algorithms for multi-modal pathfinding, and integrating coach-level crowd guidance.",
        body_style
    ))

    story.append(Spacer(1, 10))

    # Shift Section 4 to start on its own page
    story.append(PageBreak())

    # 4. BASIC APPROACH & METHODOLOGY
    story.append(Paragraph("4. BASIC APPROACH &amp; SYSTEM METHODOLOGY", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#CBD5E1"), spaceAfter=6))
    story.append(Paragraph(
        "The project applies fundamental Computer Science principles and algorithms to model, query, and optimize transit operations:",
        body_style
    ))

    # Data Structures Table
    ds_data = [
        [
            Paragraph("<b>Data Structure</b>", cell_header_style),
            Paragraph("<b>Implementation in TransitMate</b>", cell_header_style),
            Paragraph("<b>Time Complexity</b>", cell_header_style),
            Paragraph("<b>Justification &amp; Role</b>", cell_header_style)
        ],
        [
            Paragraph("<b>Adjacency List</b>", cell_body_bold),
            Paragraph("Graph representation of stops and route segments", cell_body_style),
            Paragraph("O(V + E) Space", cell_body_style),
            Paragraph("Efficiently stores sparse transit graphs without O(V^2) matrix overhead.", cell_body_style)
        ],
        [
            Paragraph("<b>Min-Priority Queue (Min-Heap)</b>", cell_body_bold),
            Paragraph("Priority tracking in Dijkstra's shortest path search", cell_body_style),
            Paragraph("O(log V) per op", cell_body_style),
            Paragraph("Quickly extracts the unvisited transit stop with lowest cumulative time.", cell_body_style)
        ],
        [
            Paragraph("<b>Hash Map (Key-Value)</b>", cell_body_bold),
            Paragraph("Telemetry vehicle lookup indexed by tripKey / vehicleId", cell_body_style),
            Paragraph("O(1) Avg Lookup", cell_body_style),
            Paragraph("Guarantees instant retrieval of vehicle coordinates for passenger queries.", cell_body_style)
        ],
        [
            Paragraph("<b>Circular Queue (Ring Buffer)</b>", cell_body_bold),
            Paragraph("Rolling window of last N GPS coordinate points", cell_body_style),
            Paragraph("O(1) Insert/Pop", cell_body_style),
            Paragraph("Smooths GPS sensor noise and computes accurate instantaneous speed.", cell_body_style)
        ],
        [
            Paragraph("<b>Arrays &amp; Vectors</b>", cell_body_bold),
            Paragraph("Coach/section crowd state vectors (Low, Medium, High)", cell_body_style),
            Paragraph("O(1) Access", cell_body_style),
            Paragraph("Enables fast linear evaluation to find the least crowded coach for boarding.", cell_body_style)
        ],
    ]

    ds_table = Table(ds_data, colWidths=[110, 130, 84, 180])
    ds_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
    ]))
    story.append(ds_table)
    story.append(Spacer(1, 8))

    story.append(Paragraph("4.2 Algorithmic Pipeline", h2_style))
    story.append(Paragraph("<b>A. Multi-Modal Shortest Path Computation (Modified Dijkstra's Algorithm):</b><br/>"
                           "The transit grid is modeled as a directed weighted graph G = (V, E). Edge weights dynamically incorporate travel time, traffic congestion delays, and transfer overhead penalties: "
                           "<i>w(u, v) = t_travel(u, v) + t_delay(u, v) + t_transfer(u, v)</i>. A min-heap priority queue extracts the vertex with minimum tentative cost until the target stop is reached, returning the optimal route combination.", body_style))
    
    story.append(Paragraph("<b>B. Real-Time Telemetry &amp; Distance Approximation:</b><br/>"
                           "Vehicle coordinates are ingested periodically from driver devices. The <b>Haversine Formula</b> evaluates spherical surface distance to downstream route stops: "
                           "<i>a = sin²(Δφ/2) + cos(φ₁)cos(φ₂)sin²(Δλ/2)</i> and <i>d = 2R · atan2(√a, √(1-a))</i>. Dynamic ETA is computed by combining remaining distance with instantaneous rolling speed.", body_style))

    story.append(Paragraph("<b>C. Coach-by-Coach Crowd Intelligence:</b><br/>"
                           "Vehicles are discretized into sections (e.g., Coach 1 to 6 for Metro; Front, Middle, Back for buses). A composite cost score is computed: "
                           "<i>Cost(coach) = α · OccupancyLevel + β · DistanceFromUserGate</i>. The algorithm recommends the gate with the optimal trade-off between walking distance and seating comfort.", body_style))

    story.append(Paragraph("4.3 Technical Stack", h2_style))
    story.append(Paragraph("• <b>Frontend Layer:</b> React.js, Tailwind CSS, Lucide Icons, Leaflet / OpenStreetMap mapping.", bullet_style))
    story.append(Paragraph("• <b>Backend Services:</b> Node.js, Express.js (Express server + Vercel Serverless Functions).", bullet_style))
    story.append(Paragraph("• <b>Communication Protocols:</b> RESTful endpoints for route querying; WebSockets / Server-Sent Events for real-time telemetry streaming.", bullet_style))
    story.append(Paragraph("• <b>Data Persistence:</b> In-memory operational cache backed by localized JSON datasets and GTFS scrapers.", bullet_style))

    story.append(Spacer(1, 10))

    # Shift Section 5 (References) cleanly to its own page
    story.append(PageBreak())

    # 5. REFERENCES
    story.append(Paragraph("5. REFERENCES", h1_style))
    story.append(HRFlowable(width="100%", thickness=0.8, color=colors.HexColor("#CBD5E1"), spaceAfter=6))
    
    ref_1 = (
        "<b>[1] Intelligent Bus Transportation Systems (IBTS) Literature Review &amp; Automated Vehicle Location Frameworks:</b><br/>"
        "Google Scholar Research Survey: <font color='#1E3A8A'><u>https://share.google/RTDI7eSHpDq2ZzzxN</u></font>"
    )
    ref_2 = (
        "<b>[2] Delling, D., Pajor, T., &amp; Werneck, R. F. (2014):</b> "
        "<i>Round-Based Public Transit Routing (RAPTOR)</i>. Transportation Science, 49(3), 428–440."
    )
    ref_3 = (
        "<b>[3] General Transit Feed Specification (GTFS) &amp; GTFS-Realtime Reference:</b> "
        "Standardized Vehicle Positioning Protocol Buffers, Google Developers / MobilityData."
    )
    ref_4 = (
        "<b>[4] Bastia, S. K., et al. (2020):</b> "
        "<i>IoT-Enabled Urban Transit Tracking and Real-Time Arrival Prediction</i>, IEEE International Conference on Computing and Communications."
    )

    story.append(Paragraph(ref_1, body_style))
    story.append(Paragraph(ref_2, body_style))
    story.append(Paragraph(ref_3, body_style))
    story.append(Paragraph(ref_4, body_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"SUCCESS: Re-generated PDF with dedicated Cover Page at {filename}")

if __name__ == '__main__':
    pdf_path = os.path.abspath("TransitMate_Project_Report.pdf")
    build_pdf(pdf_path)
