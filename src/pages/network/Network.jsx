import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";

import {
  getNetworkSnapshot,
  networkTimeline,
} from "../../data/network";

import { NetworkMap } from "../../components/map/NetworkMap";

/* ==========================================================================
   FILTERS
   ========================================================================== */

const filters = [
  "ALL",
  "SHIPMENTS",
  "VEHICLES",
  "WAREHOUSES",
  "ROUTES",
];

const statusOptions = [
  "ALL",
  "Healthy",
  "Active",
  "Warning",
  "Critical",
  "In Transit",
  "Delayed",
];

const regionOptions = [
  "ALL",
  "North",
  "West",
  "South",
  "East",
  "Central",
];

/* ==========================================================================
   HEADER
   ========================================================================== */

function NetworkHeader({ selectedTime }) {
  const isLive = selectedTime >= networkTimeline.end;

  return (
    <div className="flex flex-col gap-4 border-b border-[#18304A] pb-5 xl:flex-row xl:items-end xl:justify-between">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#38BDF8]">
          Operations / Network
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-white">
          NETWORK
        </h1>

        <p className="mt-1 text-[13px] text-[#7F91A5]">
          {isLive
            ? "Live view of your logistics network"
            : `Historical view · ${new Intl.DateTimeFormat("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }).format(new Date(selectedTime))}`}
        </p>
      </div>

      <div
        className={`flex items-center gap-2 text-[11px] font-medium ${
          isLive ? "text-[#22C55E]" : "text-[#FACC15]"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            isLive ? "bg-[#22C55E]" : "bg-[#FACC15]"
          } shadow-[0_0_8px_rgba(34,197,94,0.65)]`}
        />

        {isLive ? "NETWORK LIVE" : "VIEWING HISTORY"}
      </div>
    </div>
  );
}

/* ==========================================================================
   FILTERS
   ========================================================================== */

function NetworkFilters({
  filter,
  setFilter,
  statusFilter,
  setStatusFilter,
  regionFilter,
  setRegionFilter,
  search,
  setSearch,
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#18304A] py-3 xl:flex-row xl:items-center xl:justify-between">
      <div className="flex flex-wrap gap-1">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`border-b-2 px-3 py-2 text-[10px] font-semibold tracking-[0.08em] transition-colors ${
              filter === item
                ? "border-[#2196F3] text-[#38BDF8]"
                : "border-transparent text-[#7F91A5] hover:text-white"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="appearance-none border-b border-[#18304A] bg-transparent px-3 py-2 pr-7 text-[11px] text-[#A7B3C2] outline-none transition-colors hover:text-white"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option} className="bg-[#07111F] text-white">
                {option === "ALL" ? "Status" : option}
              </option>
            ))}
          </select>

          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#A7B3C2]"
          />
        </div>

        <div className="relative">
          <select
            aria-label="Filter by region"
            value={regionFilter}
            onChange={(event) => setRegionFilter(event.target.value)}
            className="appearance-none border-b border-[#18304A] bg-transparent px-3 py-2 pr-7 text-[11px] text-[#A7B3C2] outline-none transition-colors hover:text-white"
          >
            {regionOptions.map((option) => (
              <option key={option} value={option} className="bg-[#07111F] text-white">
                {option === "ALL" ? "Region" : option}
              </option>
            ))}
          </select>

          <ChevronDown
            size={13}
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#A7B3C2]"
          />
        </div>

        <label className="flex min-w-[190px] items-center gap-2 border-b border-[#18304A] px-3 py-2">
          <Search
            size={14}
            className="text-[#6F7D8E]"
          />

          <input
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search network..."
            className="w-full bg-transparent text-[11px] text-white outline-none placeholder:text-[#6F7D8E]"
          />
        </label>
      </div>
    </div>
  );
}

/* ==========================================================================
   NETWORK STATUS
   ========================================================================== */

function NetworkStatus({ metrics }) {
  const summary = [
    [
      "ACTIVE ROUTES",
      metrics.activeRoutes,
    ],
    [
      "ACTIVE VEHICLES",
      metrics.activeVehicles,
    ],
    [
      "SHIPMENTS IN TRANSIT",
      metrics.inTransit,
    ],
    ["WAREHOUSES ONLINE", "36"],
  ];

  return (
    <section className="border-y border-[#18304A] py-4">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4 xl:flex-1">
          {summary.map(
            ([label, value]) => (
              <div
                key={label}
                className="border-l border-[#18304A] pl-4"
              >
                <p className="text-[9px] tracking-[0.12em] text-[#6F7D8E]">
                  {label}
                </p>

                <p className="mt-1 text-xl font-semibold text-white">
                  {value}
                </p>
              </div>
            )
          )}
        </div>

        <div className="flex items-center gap-5 border-t border-[#18304A] pt-4 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
          <div>
            <p className="text-[9px] tracking-[0.12em] text-[#6F7D8E]">
              NETWORK HEALTH
            </p>

            <p className="mt-1 text-2xl font-semibold text-white">
              {metrics.health}
            </p>
          </div>

          <div>
            <p className="flex items-center gap-2 text-[11px] text-[#22C55E]">
              <span className="h-2 w-2 rounded-full bg-[#22C55E]" />

              Operational
            </p>

            <p className="mt-2 text-[10px] text-[#7F91A5]">
              Healthy{" "}
              <span className="text-[#22C55E]">
                72
              </span>

              <span className="mx-1">
                /
              </span>

              At Risk{" "}
              <span className="text-[#FACC15]">
                11
              </span>

              <span className="mx-1">
                /
              </span>

              Critical{" "}
              <span className="text-[#EF4444]">
                3
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==========================================================================
   ACTIVITY
   ========================================================================== */

function NetworkActivity({ activity }) {
  return (
    <section className="py-6">
      <div className="flex items-end justify-between border-b border-[#18304A] pb-3">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.16em] text-[#38BDF8]">
            LIVE ACTIVITY
          </p>

          <h2 className="mt-1 text-lg font-semibold text-white">
            Network events
          </h2>
        </div>

        <span className="text-[10px] text-[#6F7D8E]">
          Last 10 minutes
        </span>
      </div>

      <div className="divide-y divide-[#18304A]">
        {activity.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                item.tone === "red"
                  ? "bg-[#EF4444]"
                  : item.tone === "yellow"
                  ? "bg-[#FACC15]"
                  : "bg-[#2196F3]"
              }`}
            />

            <div className="flex-1">
              <p className="text-[12px] font-semibold text-white">
                {item.object}{" "}

                <span className="font-normal text-[#7F91A5]">
                  {item.location}
                </span>
              </p>

              <p className="mt-1 text-[11px] text-[#A7B3C2]">
                {item.event}
              </p>
            </div>

            <span className="text-[10px] text-[#6F7D8E]">
              {item.time}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ==========================================================================
   MAIN
   ========================================================================== */

function Network() {
  const [filter, setFilter] =
    useState("ALL");

  const [statusFilter, setStatusFilter] =
    useState("ALL");

  const [regionFilter, setRegionFilter] =
    useState("ALL");

  const [search, setSearch] =
    useState("");

  const [selected, setSelected] =
    useState(null);

  const [
    selectedTime,
    setSelectedTime,
  ] = useState(networkTimeline.end);

  const snapshot =
    getNetworkSnapshot(selectedTime);

  const topSummary = [
    [
      "Shipments",
      snapshot.metrics.inTransit,
    ],
    [
      "Vehicles",
      snapshot.metrics.activeVehicles,
    ],
    ["Warehouses", "36"],
    [
      "Alerts",
      snapshot.metrics.alerts,
    ],
  ];

  return (
    <main className="min-h-screen min-w-0 bg-[#020812] px-5 pb-12 text-[#F5F7FA] lg:px-7">
      <div className="mx-auto max-w-[1600px]">
        <NetworkHeader selectedTime={selectedTime} />

        {/* TOP SUMMARY */}
        <div className="flex flex-wrap border-b border-[#18304A] py-4">
          {topSummary.map(
            ([label, value]) => (
              <div
                key={label}
                className="min-w-[50%] border-l border-[#18304A] py-1 pl-3 sm:min-w-0 sm:flex-1"
              >
                <p className="text-[9px] uppercase tracking-[0.12em] text-[#6F7D8E]">
                  {label}
                </p>

                <p
                  className={`mt-1 text-xl font-semibold ${
                    label === "Alerts"
                      ? "text-[#F87171]"
                      : "text-white"
                  }`}
                >
                  {value}
                </p>
              </div>
            )
          )}
        </div>

        {/* FILTERS */}
        <NetworkFilters
          filter={filter}
          setFilter={setFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          regionFilter={regionFilter}
          setRegionFilter={setRegionFilter}
          search={search}
          setSearch={setSearch}
        />

        {/* MAP */}
        <NetworkMap
          filter={filter}
          search={search}
          statusFilter={statusFilter}
          regionFilter={regionFilter}
          selected={selected}
          onSelect={setSelected}
          onClose={() =>
            setSelected(null)
          }
          snapshot={snapshot}
          selectedTime={selectedTime}
          onTimeChange={setSelectedTime}
          onReturnLive={() =>
            setSelectedTime(
              networkTimeline.end
            )
          }
        />

        {/* STATUS */}
        <div className="mt-4">
          <NetworkStatus
            metrics={snapshot.metrics}
          />
        </div>

        {/* ACTIVITY */}
        <NetworkActivity
          activity={snapshot.activity}
        />
      </div>
    </main>
  );
}

export default Network;