import { useEffect, useState } from "react";
import { Activity, Crosshair, Minus, Plus, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Popup,
  Tooltip,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import { routes, warehouses } from "../../data/network";
import TimeMachine from "../../pages/network/TimeMachine.fixed";

const cityRegions = {
  Delhi: "North",
  Jaipur: "North",
  Ahmedabad: "West",
  Mumbai: "West",
  Hyderabad: "South",
  Bengaluru: "South",
  Chennai: "South",
  Kolkata: "East",
};

function normalizeStatus(value = "") {
  return String(value).trim().toLowerCase();
}

function matchesStatus(item, selectedStatus) {
  if (!selectedStatus || selectedStatus === "ALL") return true;

  const status = normalizeStatus(item?.status);
  const wanted = normalizeStatus(selectedStatus);

  if (status === wanted) return true;

  if (wanted === "healthy" && status === "active") return true;
  if (wanted === "active" && status === "healthy") return true;

  return false;
}

function getRegion(city) {
  return cityRegions[city] || "Central";
}

function matchesRegion(item, selectedRegion) {
  if (!selectedRegion || selectedRegion === "ALL") return true;

  if (item?.city) {
    return getRegion(item.city) === selectedRegion;
  }

  if (item?.origin || item?.destination) {
    const cities = [item.origin, item.destination].filter(Boolean);
    return cities.some((city) => getRegion(city) === selectedRegion);
  }

  return true;
}

/* ==========================================================================
   COLORS
   ========================================================================== */

const statusColors = {
  healthy: "#22C55E",
  active: "#2196F3",
  warning: "#FACC15",
  critical: "#EF4444",
};

const markerColors = {
  shipment: "#38BDF8",
  vehicle: "#FACC15",
  warehouse: "#22C55E",
};

/* ==========================================================================
   REAL GEOGRAPHIC COORDINATES
   ========================================================================== */

const CITY_COORDINATES = {
  Delhi: [28.6139, 77.209],
  Jaipur: [26.9124, 75.7873],
  Ahmedabad: [23.0225, 72.5714],
  Mumbai: [19.076, 72.8777],
  Hyderabad: [17.385, 78.4867],
  Bengaluru: [12.9716, 77.5946],
  Chennai: [13.0827, 80.2707],
  Kolkata: [22.5726, 88.3639],
};

/*
  These bounds are generated from the actual cities in our network.
  They are only used for viewport framing.
  They do NOT alter geographic positioning.
*/

const NETWORK_BOUNDS = Object.values(CITY_COORDINATES);

/* ==========================================================================
   MAP HELPERS
   ========================================================================== */

function getCityCoordinates(city) {
  return CITY_COORDINATES[city] || null;
}

function getRouteCoordinates(route) {
  if (!route) return [];

  const origin = getCityCoordinates(route.origin);
  const destination = getCityCoordinates(route.destination);

  if (!origin || !destination) return [];

  return [origin, destination];
}

function getRoutePosition(route, progress = 0) {
  if (!route) return null;

  const origin = getCityCoordinates(route.origin);
  const destination = getCityCoordinates(route.destination);

  if (!origin || !destination) return null;

  const safeProgress = Math.max(
    0,
    Math.min(1, progress)
  );

  return [
    origin[0] +
      (destination[0] - origin[0]) *
        safeProgress,

    origin[1] +
      (destination[1] - origin[1]) *
        safeProgress,
  ];
}

/* ==========================================================================
   MAP READY / AUTO FIT
   ========================================================================== */

function MapReady() {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();

      map.fitBounds(NETWORK_BOUNDS, {
        padding: [55, 55],
        maxZoom: 5.5,
      });
    }, 120);

    return () => clearTimeout(timer);
  }, [map]);

  return null;
}

/* ==========================================================================
   LEAFLET CONTROLS
   ========================================================================== */

function LeafletControls() {
  const map = useMap();

  const recenterMap = () => {
    map.flyToBounds(NETWORK_BOUNDS, {
      padding: [55, 55],
      maxZoom: 5.5,
      duration: 0.7,
    });
  };

  return (
    <>
      {/* ZOOM CONTROLS */}
      <div className="absolute right-4 top-4 z-[1000] flex flex-col overflow-hidden rounded-md border border-[#18304A] bg-[#07111F]/95 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => map.zoomIn()}
          className="flex h-9 w-9 items-center justify-center text-[#A7B3C2] transition-colors hover:bg-[#0D1D30] hover:text-white"
          aria-label="Zoom in"
        >
          <Plus size={15} />
        </button>

        <span className="h-px bg-[#18304A]" />

        <button
          type="button"
          onClick={() => map.zoomOut()}
          className="flex h-9 w-9 items-center justify-center text-[#A7B3C2] transition-colors hover:bg-[#0D1D30] hover:text-white"
          aria-label="Zoom out"
        >
          <Minus size={15} />
        </button>
      </div>

      {/* RECENTER */}
      <button
        type="button"
        onClick={recenterMap}
        className="absolute right-4 top-[5.75rem] z-[1000] flex h-9 w-9 items-center justify-center rounded-md border border-[#18304A] bg-[#07111F]/95 text-[#A7B3C2] shadow-lg backdrop-blur-md transition-colors hover:bg-[#0D1D30] hover:text-white"
        aria-label="Recenter network"
      >
        <Crosshair size={13} />
      </button>
    </>
  );
}

/* ==========================================================================
   LEAFLET MAP
   ========================================================================== */

function LeafletNetworkMap({
  filter,
  search,
  statusFilter,
  regionFilter,
  snapshot,
  onSelect,
  showVehiclePopups,
}) {
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const selectMapItem = (selection) => {
    setSelectedVehicle(null);
    onSelect(selection);
  };
  const query = search.trim().toLowerCase();

  const matches = (value = "") =>
    !query ||
    String(value)
      .toLowerCase()
      .includes(query);

  const showRoutes =
    filter === "ALL" ||
    filter === "ROUTES";

  const showVehicles =
    filter === "ALL" ||
    filter === "VEHICLES";

  const showShipments =
    filter === "ALL" ||
    filter === "SHIPMENTS";

  const showWarehouses =
    filter === "ALL" ||
    filter === "WAREHOUSES";

  return (
    <>
      {/* ================================================================
          DARK INMOTION MAP THEME
          ================================================================ */}

      <style>
        {`
          /* -------------------------------------------------------------
             MAIN MAP
             ------------------------------------------------------------- */

          .inmotion-leaflet-map {
            background: #020812 !important;
            font-family: inherit;
          }

          /*
            OpenStreetMap is normally bright.

            We transform ONLY the map tiles into a dark,
            desaturated command-center style.

            Leaflet vectors / markers are NOT affected.
          */

          .inmotion-leaflet-map .leaflet-tile-pane {
            filter:
              grayscale(1)
              invert(1)
              hue-rotate(180deg)
              brightness(0.42)
              contrast(1.22)
              saturate(0.55);
          }

          .inmotion-leaflet-map .leaflet-tile {
            opacity: 0.88;
          }

          /* -------------------------------------------------------------
             MAP BACKGROUND
             ------------------------------------------------------------- */

          .inmotion-leaflet-map .leaflet-map-pane {
            background: #020812;
          }

          /* -------------------------------------------------------------
             ATTRIBUTION
             ------------------------------------------------------------- */

          .inmotion-leaflet-map .leaflet-control-attribution {
            background: rgba(2, 8, 18, 0.88) !important;
            color: rgba(127, 145, 165, 0.7) !important;
            border-top-left-radius: 4px;
            font-size: 8px;
            padding: 2px 5px;
          }

          .inmotion-leaflet-map .leaflet-control-attribution a {
            color: rgba(56, 189, 248, 0.75) !important;
          }

          /* -------------------------------------------------------------
             TOOLTIP
             ------------------------------------------------------------- */

          .inmotion-leaflet-map .leaflet-tooltip {
            background: rgba(7, 17, 31, 0.97);
            border: 1px solid rgba(56, 189, 248, 0.28);
            border-radius: 5px;
            color: #E5EDF6;
            box-shadow:
              0 10px 28px rgba(0, 0, 0, 0.55),
              0 0 18px rgba(33, 150, 243, 0.06);
            font-family: inherit;
            font-size: 11px;
            padding: 7px 9px;
          }

          .inmotion-leaflet-map .leaflet-tooltip-top::before {
            border-top-color: rgba(40, 80, 116, 0.95);
          }

          .inmotion-leaflet-map .leaflet-tooltip-bottom::before {
            border-bottom-color: rgba(40, 80, 116, 0.95);
          }

          .inmotion-leaflet-map .leaflet-tooltip-left::before {
            border-left-color: rgba(40, 80, 116, 0.95);
          }

          .inmotion-leaflet-map .leaflet-tooltip-right::before {
            border-right-color: rgba(40, 80, 116, 0.95);
          }

          .inmotion-leaflet-map .leaflet-popup-content-wrapper,
          .inmotion-leaflet-map .leaflet-popup-tip {
            background: #07111F;
            border: 1px solid #285074;
            color: #E5EDF6;
          }

          .inmotion-leaflet-map .leaflet-popup-content-wrapper {
            border-radius: 8px;
            box-shadow: 0 18px 45px rgba(0, 0, 0, 0.6);
          }

          .inmotion-leaflet-map .leaflet-popup-content {
            margin: 12px;
          }

          .inmotion-leaflet-map .leaflet-popup-close-button {
            color: #A7B3C2 !important;
          }

          /* -------------------------------------------------------------
             REMOVE DEFAULT FOCUS OUTLINE
             ------------------------------------------------------------- */

          .inmotion-leaflet-map .leaflet-interactive:focus {
            outline: none;
          }
        `}
      </style>

      <MapContainer
        center={[22.5, 79.2]}
        zoom={5}
        minZoom={4}
        maxZoom={9}
        zoomSnap={0.5}
        zoomDelta={0.5}
        zoomControl={false}
        scrollWheelZoom={true}
        doubleClickZoom={true}
        dragging={true}
        className="inmotion-leaflet-map absolute inset-0 z-10 h-full w-full"
      >
        {/* ================================================================
            KEYLESS OPENSTREETMAP BASE
            ================================================================ */}

        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapReady />

        <LeafletControls />

        {/* ================================================================
            ROUTES
            ================================================================ */}

        {showRoutes &&
          snapshot.routes
            .filter((route) => matchesStatus(route, statusFilter))
            .filter((route) => matchesRegion(route, regionFilter))
            .map((route) => {
            const coordinates =
              getRouteCoordinates(route);

            if (coordinates.length !== 2) {
              return null;
            }

            const routeColor =
              statusColors[route.status] ||
              "#2196F3";

            return (
              <Polyline
                key={route.id}
                positions={coordinates}
                pathOptions={{
                  color: routeColor,
                  weight: 3,
                  opacity: 0.9,
                  dashArray:
                    route.status === "warning"
                      ? "7 6"
                      : undefined,
                }}
                eventHandlers={{
                click: () =>
                  selectMapItem({
                      type: "route",
                      data: route,
                    }),
                }}
              >
                <Tooltip
                  direction="center"
                  sticky
                  className="inmotion-tooltip"
                >
                  <div>
                    <strong>
                      {route.name}
                    </strong>

                    <br />

                    {route.origin} →{" "}
                    {route.destination}
                  </div>
                </Tooltip>
              </Polyline>
            );
          })}

        {/* ================================================================
            WAREHOUSES
            ================================================================ */}

        {showWarehouses &&
          warehouses
            .filter((warehouse) => matchesStatus(warehouse, statusFilter))
            .filter((warehouse) => matchesRegion(warehouse, regionFilter))
            .filter((warehouse) =>
              matches(
                `${warehouse.name} ${warehouse.city}`
              )
            )
            .map((warehouse) => {
              const position =
                getCityCoordinates(
                  warehouse.city
                );

              if (!position) return null;

              const color =
                statusColors[
                  warehouse.status
                ] ||
                markerColors.warehouse;

              return (
                <CircleMarker
                  key={warehouse.id}
                  center={position}
                  radius={7}
                  pathOptions={{
                    color,
                    fillColor: "#07111F",
                    fillOpacity: 1,
                    weight: 2.5,
                  }}
                  eventHandlers={{
                    click: () =>
                      selectMapItem({
                        type: "warehouse",
                        data: warehouse,
                      }),
                  }}
                >
                  <Tooltip
                    direction="right"
                    offset={[10, 0]}
                    className="inmotion-tooltip"
                  >
                    <div>
                      <strong>
                        {warehouse.city}
                      </strong>

                      <br />

                      {warehouse.name}
                    </div>
                  </Tooltip>
                </CircleMarker>
              );
            })}

        {/* ================================================================
            VEHICLES
            ================================================================ */}

        {showVehicles &&
          snapshot.vehicles
            .filter((vehicle) => matchesStatus(vehicle, statusFilter))
            .filter((vehicle) => {
              if (!vehicle?.routeId) return matchesRegion(vehicle, regionFilter);

              const route = snapshot.routes.find((item) => item.id === vehicle.routeId);
              return matchesRegion(route || vehicle, regionFilter);
            })
            .filter((vehicle) =>
              matches(
                `${vehicle.id} ${vehicle.registration} ${vehicle.driver}`
              )
            )
            .map((vehicle) => {
              const route =
                snapshot.routes.find(
                  (item) =>
                    item.id ===
                    vehicle.routeId
                );

              const position =
                getRoutePosition(
                  route,
                  vehicle.progress
                );

              if (!position) return null;

              return (
                <CircleMarker
                  key={vehicle.id}
                  center={position}
                  radius={6}
                  pathOptions={{
                    color: "#07111F",
                    fillColor:
                      markerColors.vehicle,
                    fillOpacity: 1,
                    weight: 2,
                  }}
                  eventHandlers={{
                    click: () => {
                      if (showVehiclePopups) {
                        onSelect(null);
                        setSelectedVehicle({
                          vehicle,
                          route,
                          position,
                        });
                      } else {
                        selectMapItem({
                          type: "vehicle",
                          data: vehicle,
                        });
                      }
                    },
                  }}
                >
                  <Tooltip
                    direction="top"
                    className="inmotion-tooltip"
                  >
                    <div>
                      <strong>
                        TRUCK{" "}
                        {vehicle.registration}
                      </strong>

                      <br />

                      {vehicle.driver}
                    </div>
                  </Tooltip>
                </CircleMarker>
              );
            })}

        {/* ================================================================
            SHIPMENTS
            ================================================================ */}

        {showShipments &&
          snapshot.shipments
            .filter((shipment) => matchesStatus(shipment, statusFilter))
            .filter((shipment) => {
              if (!shipment?.routeId) return matchesRegion(shipment, regionFilter);

              const route = snapshot.routes.find((item) => item.id === shipment.routeId);
              return matchesRegion(route || shipment, regionFilter);
            })
            .filter((shipment) =>
              matches(
                `${shipment.id} ${shipment.name} ${shipment.vehicleId}`
              )
            )
            .map((shipment) => {
              const route =
                snapshot.routes.find(
                  (item) =>
                    item.id ===
                    shipment.routeId
                );

              const position =
                getRoutePosition(
                  route,
                  shipment.progress
                );

              if (!position) return null;

              const color =
                shipment.status ===
                "Delayed"
                  ? "#EF4444"
                  : markerColors.shipment;

              return (
                <CircleMarker
                  key={shipment.id}
                  center={position}
                  radius={4}
                  pathOptions={{
                    color,
                    fillColor: color,
                    fillOpacity: 1,
                    weight: 0,
                  }}
                  eventHandlers={{
                    click: () =>
                      selectMapItem({
                        type: "shipment",
                        data: shipment,
                      }),
                  }}
                >
                  <Tooltip
                    direction="top"
                    className="inmotion-tooltip"
                  >
                    <div>
                      <strong>
                        {shipment.id}
                      </strong>

                      <br />

                      {shipment.name}
                    </div>
                  </Tooltip>
                </CircleMarker>
              );
            })}
            {showVehiclePopups && selectedVehicle && (
              <Popup
                position={selectedVehicle.position}
                className="inmotion-fleet-popup"
                closeButton={false}
                closeOnClick={false}
              >
                <div className="min-w-[180px] pr-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[9px] font-semibold tracking-[0.14em] text-[#38BDF8]">
                        FLEET VEHICLE
                      </p>
                      <h3 className="mt-1 text-[13px] font-semibold text-white">
                        {selectedVehicle.vehicle.registration || selectedVehicle.vehicle.id}
                      </h3>
                    </div>
                    <button
                      type="button"
                      aria-label="Close vehicle popup"
                      onClick={(event) => {
                        event.stopPropagation();
                        setSelectedVehicle(null);
                      }}
                      className="text-[#6F7D8E] transition-colors hover:text-white"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <div className="mt-2 space-y-1.5 border-t border-[#18304A] pt-2 text-[10px]">
                    <p>
                      <span className="text-[#7F91A5]">Driver</span>
                      <span className="float-right text-[#E5EDF6]">
                        {selectedVehicle.vehicle.driver || "—"}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#7F91A5]">Status</span>
                      <span className="float-right text-[#E5EDF6]">
                        {selectedVehicle.vehicle.status || "—"}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#7F91A5]">Route</span>
                      <span className="float-right pl-2 text-right text-[#E5EDF6]">
                        {selectedVehicle.route?.name || "—"}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#7F91A5]">Map position</span>
                      <span className="float-right text-right text-[#E5EDF6]">
                        {selectedVehicle.position[0].toFixed(3)},{" "}
                        {selectedVehicle.position[1].toFixed(3)}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#7F91A5]">Assigned shipment</span>
                      <span className="float-right text-[#E5EDF6]">
                        {selectedVehicle.vehicle.shipmentId || "—"}
                      </span>
                    </p>
                    <p>
                      <span className="text-[#7F91A5]">ETA</span>
                      <span className="float-right text-[#E5EDF6]">
                        {selectedVehicle.vehicle.eta || "—"}
                      </span>
                    </p>
                  </div>
                </div>
              </Popup>
            )}
      </MapContainer>
    </>
  );
}


/* ==========================================================================
   MAP SECTION
   ========================================================================== */

export function NetworkMap({
  filter,
  search,
  statusFilter,
  regionFilter,
  selected,
  onSelect,
  onClose,
  snapshot,
  selectedTime,
  onTimeChange,
  onReturnLive,
  showTimeMachine = true,
  showVehiclePopups = false,
}) {
  return (
    <div className="relative h-[460px] overflow-hidden border-y border-[#18304A] bg-[#020812] sm:h-[500px]">
      {/* GRID OVERLAY */}
      <div
        className="pointer-events-none absolute inset-0 z-20 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(rgba(33,150,243,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(33,150,243,0.055) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* BLUE COMMAND-CENTER GLOW */}
      <div className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(circle_at_50%_45%,rgba(33,150,243,0.09),transparent_52%)]" />

      {/* EDGE DARKENING */}
      <div className="pointer-events-none absolute inset-0 z-20 bg-[linear-gradient(to_bottom,rgba(2,8,18,0.08),transparent_25%,transparent_70%,rgba(2,8,18,0.28))]" />

      {/* TITLE */}
      <div className="absolute left-4 top-4 z-[1100] flex items-center gap-2 rounded-md border border-[#18304A] bg-[#07111F]/92 px-3 py-2 text-[10px] font-semibold tracking-[0.12em] text-[#A7B3C2] shadow-lg backdrop-blur-md">
        <Activity
          size={13}
          className="text-[#38BDF8]"
        />

        INDIA NETWORK
      </div>

      {/* LEAFLET MAP */}
      <LeafletNetworkMap
        filter={filter}
        search={search}
        statusFilter={statusFilter}
        regionFilter={regionFilter}
        snapshot={snapshot}
        onSelect={onSelect}
        showVehiclePopups={showVehiclePopups}
      />

      {/* LEGEND */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-[1100] flex flex-wrap gap-x-4 gap-y-2 rounded-md border border-[#18304A]/80 bg-[#07111F]/88 px-3 py-2 text-[10px] text-[#8B9AAF] shadow-lg backdrop-blur-md">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
          Warehouse
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-px w-4 bg-[#2196F3]" />
          Active route
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FACC15]" />
          Vehicle
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
          Shipment
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#FACC15]" />
          At risk
        </span>

        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
          Critical
        </span>
      </div>

      {/* DETAILS */}
      {selected && (
        <NetworkDetailsPanel
          selection={selected}
          onClose={onClose}
        />
      )}

      {showTimeMachine && (
        <TimeMachine
          selectedTime={selectedTime}
          onTimeChange={onTimeChange}
          onReturnLive={onReturnLive}
        />
      )}
    </div>
  );
}

/* ==========================================================================
   DETAILS PANEL
   ========================================================================== */

function NetworkDetailsPanel({
  selection,
  onClose,
}) {
  const navigate = useNavigate();

  const { type, data } = selection;

  let details = [];

  if (type === "warehouse") {
    details = [
      [
        "Active shipments",
        data.activeShipments,
      ],
      ["Vehicles", data.vehicles],
      ["On-time rate", data.onTimeRate],
      ["Alerts", data.alerts],
    ];
  }

  if (type === "vehicle") {
    const route = routes.find(
      (item) => item.id === data.routeId
    );

    details = [
      ["Driver", data.driver],
      ["Status", data.status],
      ["Current route", route?.name],
      ["ETA", data.eta],
      ["Shipment", data.shipmentId],
    ];
  }

  if (type === "route") {
    details = [
      ["Distance", data.distance],
      [
        "Active vehicles",
        data.activeVehicles,
      ],
      ["Shipments", data.shipments],
      ["On-time", data.onTimeRate],
      [
        "At risk",
        `${data.atRisk} shipments`,
      ],
    ];
  }

  if (type === "shipment") {
    details = [
      ["Route", data.name],
      ["Status", data.status],
      ["Vehicle", data.vehicleId],
      ["ETA", data.eta],
    ];
  }

  let title = data.id;

  if (type === "warehouse") {
    title = data.name;
  }

  if (type === "vehicle") {
    title = `TRUCK ${data.registration}`;
  }

  if (type === "route") {
    title = data.name;
  }

  const path =
    type === "warehouse"
      ? `/app/warehouses/${data.id}`
      : type === "vehicle"
      ? `/app/fleet/${data.id}`
      : type === "route"
      ? `/app/network/routes/${data.id}`
      : `/app/shipments/${data.id}`;

  return (
    <div className="absolute right-4 top-20 z-[1200] w-[250px] rounded-lg border border-[#285074] bg-[#07111F]/96 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.6)] backdrop-blur-md">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.14em] text-[#38BDF8]">
            {type.toUpperCase()}
          </p>

          <h3 className="mt-1 text-[14px] font-semibold text-white">
            {title}
          </h3>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="text-[#6F7D8E] transition-colors hover:text-white"
          aria-label="Close details"
        >
          <X size={15} />
        </button>
      </div>

      <div className="space-y-2 border-t border-[#18304A] pt-3">
        {details.map(
          ([label, value]) => (
            <div
              key={label}
              className="flex justify-between gap-3 text-[11px]"
            >
              <span className="text-[#7F91A5]">
                {label}
              </span>

              <span className="text-right text-[#E5EDF6]">
                {value ?? "—"}
              </span>
            </div>
          )
        )}
      </div>

      <button
        type="button"
        onClick={() => navigate(path)}
        className="mt-4 w-full rounded-md border border-[#2196F3]/50 bg-[#2196F3]/10 px-3 py-2 text-[10px] font-semibold tracking-[0.08em] text-[#38BDF8] transition-colors hover:bg-[#2196F3]/20"
      >
        VIEW DETAILS →
      </button>
    </div>
  );
}

