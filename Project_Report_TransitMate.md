# PROJECT REPORT

---

## 1. TOP SHEET

```
=================================================================================================
                          INSTITUTE OF ENGINEERING & MANAGEMENT, KOLKATA
                         DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING
                                    3RD SEMESTER, B.TECH
=================================================================================================

PROJECT REPORT:
TRANSITMATE: INTELLIGENT REAL-TIME PUBLIC TRANSIT TRACKING, MULTI-MODAL ROUTE 
OPTIMIZATION & CROWD TELEMETRY SYSTEM USING GRAPH ALGORITHMS

-------------------------------------------------------------------------------------------------
STUDENT DETAILS:
-------------------------------------------------------------------------------------------------
Student Name         : Subhrajit Ghosh
Enrollment Number    : 12025052002510
Roll Number          : 491
Section              : G
Semester             : 3rd Semester, B.Tech
Department           : Department of Computer Science & Engineering
Academic Year        : 2025 – 2029

-------------------------------------------------------------------------------------------------
SUBMISSION DETAILS:
-------------------------------------------------------------------------------------------------
Date of Submission             : ________________________
Supervisor / Faculty In-Charge : ________________________
=================================================================================================
```

---

## 2. INTRODUCTION OF THE PROJECT TOPIC

### 2.1 Background of Urban Transit Challenges
Public transit systems form the primary lifeline of high-density metropolitan areas like Kolkata. Millions of students, office commuters, and citizens depend daily on buses operated by the West Bengal Transport Corporation (WBTC), private mini-buses, and the Kolkata Metro rail network. Despite their extensive reach, commuters face severe daily hurdles:

1. **Unpredictable Arrival Schedules:** Due to mixed traffic conditions and road bottlenecks, printed schedules and static timetable charts are rarely adhered to, resulting in unpredictable and prolonged wait times at transit stops.
2. **Disjointed Multi-Modal Travel:** Commuters traveling across transit modes (e.g., taking a bus from Salt Lake Sector V and transferring to the Kolkata Metro) lack a unified system that calculates combined shortest paths and synchronized transfer times.
3. **Lack of Dynamic Telemetry:** Passengers waiting at bus stops typically have no reliable way to verify whether an approaching vehicle has already passed, is stuck in traffic, or is on schedule.
4. **Severe Compartment Overcrowding:** Passengers frequently board already overcrowded coaches or front sections of buses, while rear sections or adjacent metro coaches remain comparatively less occupied.

### 2.2 Project Vision & Overview: TransitMate
**TransitMate** is an integrated web-based smart transit navigation and tracking system. It models the metropolitan transport network using graph data structures and processes real-time vehicle telemetry to provide:
- **Optimal Route Discovery:** Fast, multi-criteria route recommendations combining buses and metro lines.
- **Live Vehicle Telemetry:** Dynamic vehicle positioning, accurate remaining stop counts, and live Estimated Time of Arrival (ETA).
- **Coach-Wise Crowd Guidance:** Visual section-by-section crowd occupancy analytics that recommend the best platform gate or vehicle section for comfortable boarding.

### 2.3 Key Objectives
- **Graph-Based Transit Modeling:** Represent road intersections, bus stands, and metro platforms as a weighted directed graph to execute shortest path algorithms.
- **Low-Cost Real-Time Ingestion:** Enable dynamic GPS updates from driver smartphones or vehicle IoT nodes via lightweight HTTP/WebSocket endpoints without requiring expensive proprietary telematics hardware.
- **Passenger Optimization:** Provide commuters with live ETA, upcoming stop alerts, and coach density ratings to distribute station and vehicle load evenly.

---

## 3. LITERATURE SURVEY

A detailed study of existing transit systems, research papers, and commercial solutions was conducted to analyze existing capabilities and identify clear technical gaps.

| Serial No. | System / Study Reference | Core Features & Mechanism | Limitations & Research Gaps |
| :---: | :--- | :--- | :--- |
| **1** | **Intelligent Bus Transportation Systems (IBTS) & AVL Architectures**<br>*Reference Link:* [Google Scholar Search Link](https://share.google/RTDI7eSHpDq2ZzzxN) | Systematic design of Automated Vehicle Location (AVL), GPS/GSM transceiver nodes, and dynamic passenger arrival notification displays. | Traditional implementations require dedicated on-board hardware boxes and central servers without localized crowd balance or multi-modal metro-bus graph routing. |
| **2** | **Static Timetable Systems (WBTC & Public Schedules)** | Fixed paper and digital timetable listings specifying departure frequencies from originating depots. | Static and non-reactive; completely fails during traffic congestion, bad weather, or unscheduled breakdowns. |
| **3** | **Google Maps Transit Routing** | Multi-modal path computation using General Transit Feed Specification (GTFS) data across metropolitan transit corridors. | Primarily tuned for scheduled transit; lacks granular compartment-wise crowd intelligence and suffers from incomplete tracking coverage on regional state/private buses. |
| **4** | **Regional State Transit Applications (e.g., Pathadisha)** | GPS tracking for select state-operated corridors in Kolkata using on-board vehicle units. | Frequent server timeouts during peak rush hours, monolithic architecture, and lack of coach-wise crowd distribution guidance. |
| **5** | **RAPTOR Algorithm (Delling et al., Microsoft Research)** | Round-Based Public Transit Routing that computes non-dominated Pareto-optimal journeys without priority queues. | Highly memory-intensive and computationally rigid when handling continuous dynamic GPS updates and live traffic delay adjustments. |

### 3.1 Gap Analysis & Problem Formulation
Research on **Intelligent Bus Transportation Systems** highlights that real-time positioning and arrival time predictions significantly increase commuter satisfaction and transit ridership. However, traditional implementations require expensive on-board telematics hardware and proprietary protocols.

**TransitMate bridges this gap** by:
1. Adopting a low-cost, software-driven GPS ingestion model accessible via drivers' mobile devices.
2. Implementing standard Computer Science graph algorithms (Dijkstra's with Min-Heaps) for dynamic multi-modal route computation.
3. Introducing coach-level crowd telemetry and proximity recommendations.

---

## 4. BASIC APPROACH & SYSTEM METHODOLOGY

The project applies fundamental Computer Science principles to model, query, and optimize transit operations:

### 4.1 Data Structures Utilized and Their Significance

| Data Structure | Implementation in TransitMate | Time Complexity | Justification & Role |
| :--- | :--- | :---: | :--- |
| **Adjacency List** | Graph representation of transit stops and route segments. | $\mathcal{O}(V + E)$ Space | Efficiently stores sparse transportation graphs without the $\mathcal{O}(V^2)$ memory overhead of adjacency matrices. |
| **Min-Priority Queue (Binary Min-Heap)** | Priority tracking in Dijkstra's shortest path calculation. | $\mathcal{O}(\log V)$ per extract/insert | Quickly extracts the unvisited transit node with the minimum cumulative transit time. |
| **Hash Map / Key-Value Store** | Telemetry vehicle lookup table indexed by `tripKey` or `vehicleId`. | $\mathcal{O}(1)$ Average Search / Update | Guarantees instant retrieval of vehicle coordinates and status for concurrent passenger queries. |
| **Circular Queue / Ring Buffer** | Rolling window of the last $N$ GPS coordinate readings per vehicle. | $\mathcal{O}(1)$ Insert / Pop | Smooths out GPS sensor noise, filters invalid outliers, and calculates accurate instantaneous speed. |
| **Arrays & Sub-lists** | Coach and section crowd state vectors (e.g., Front, Middle, Back). | $\mathcal{O}(1)$ Access | Allows fast linear evaluation of coach crowd levels to find the optimal coach for boarding. |

---

### 4.2 Algorithmic Methodology

#### A. Multi-Modal Shortest Path Computation (Modified Dijkstra's Algorithm)
The transit network is modeled as a directed weighted graph $G = (V, E)$, where each vertex $v \in V$ is a bus stop or metro platform, and each edge $(u, v) \in E$ is a direct connection between consecutive stops.

The edge weight function $w(u, v)$ is calculated dynamically:
$$w(u, v) = t_{\text{travel}}(u, v) + t_{\text{congestion\_delay}}(u, v) + t_{\text{mode\_transfer}}(u, v)$$

**Algorithm Steps:**
1. Initialize distance array $dist[v] \leftarrow \infty$ for all $v \in V$, and set $dist[source] \leftarrow 0$.
2. Insert $(0, source)$ into a Min-Heap priority queue $Q$.
3. While $Q$ is not empty:
   - Extract the node $u$ with minimum tentative weight $dist[u]$.
   - If $u$ is the destination stop, terminate the search and reconstruct the path.
   - For each outgoing edge $(u, v)$ with weight $w(u, v)$:
     $$\text{If } dist[u] + w(u, v) < dist[v]:$$
     $$dist[v] \leftarrow dist[u] + w(u, v)$$
     $$\text{Insert or decrease-key }(dist[v], v) \text{ in } Q$$
4. Reconstruct the optimal path by backtracking through stored parent pointers.

---

#### B. Real-Time Telemetry & Distance Approximation
To calculate the vehicle's remaining distance to each stop along its active route, the **Haversine Formula** is computed between the vehicle's current coordinates $(\phi_1, \lambda_1)$ and the target stop coordinates $(\phi_2, \lambda_2)$:

$$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
$$d = 2 \cdot R \cdot \text{atan2}\left(\sqrt{a}, \sqrt{1 - a}\right)$$

where $R = 6371\text{ km}$ is Earth's mean radius. 

The Estimated Time of Arrival (ETA) is then derived as:
$$\text{ETA} = \frac{d}{v_{\text{current}}} + \sum t_{\text{intermediate\_stop\_dwell}}$$

---

#### C. Coach-by-Coach Crowd Intelligence Algorithm
To prevent crowding near platform entrance gates, trains and buses are subdivided into sections $C = \{c_1, c_2, \dots, c_k\}$.
Each coach has:
- A discrete occupancy level: $\text{Low} = 0$, $\text{Medium} = 1$, $\text{High} = 2$.
- A physical platform distance based on the user's entry gate index: $d(c_i) = |i - \text{UserGateIndex}| \times \text{CoachLength}$.

The system computes an optimization score:
$$\text{Cost}(c_i) = \alpha \cdot \text{OccupancyLevel}(c_i) + \beta \cdot d(c_i)$$
The coach with the minimal score is recommended to the commuter, balancing walking distance against crowd comfort.

---

### 4.3 Technical Architecture & Stack
- **Frontend Layer:** React.js, Tailwind CSS, Lucide Icons, Leaflet / OpenStreetMap mapping.
- **Backend Services:** Node.js, Express.js (supporting both standalone server and serverless function deployments).
- **Communication Protocols:** RESTful APIs for route discovery; WebSocket / Server-Sent Events for real-time telemetry streaming.
- **Data Persistence:** In-memory operational cache backed by localized JSON datasets (`/tmp/data` on cloud deployments) and extensible GTFS feeds.

---

## 5. REFERENCES

1. **Intelligent Bus Transportation Systems (IBTS) Literature Review & Automated Vehicle Location Frameworks:**  
   Google Scholar Research Survey: [https://share.google/RTDI7eSHpDq2ZzzxN](https://share.google/RTDI7eSHpDq2ZzzxN)
2. **Delling, D., Pajor, T., & Werneck, R. F. (2014):** *Round-Based Public Transit Routing (RAPTOR)*. Transportation Science, 49(3), 428–440.
3. **General Transit Feed Specification (GTFS) & GTFS-Realtime:** Standardized Vehicle Positioning Protocol Buffers, Google Developers / MobilityData.
4. **Bastia, S. K., et al. (2020):** *IoT-Enabled Urban Transit Tracking and Real-Time Arrival Prediction*, IEEE International Conference on Computing and Communications.
