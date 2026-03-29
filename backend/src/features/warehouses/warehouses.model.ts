export type WarehouseLayout = "aisles" | "zones" | "grid" | "blocks";

export interface Warehouse {
  id: string;
  name: string;
  layout: WarehouseLayout;
  config: AislesConfig | ZonesConfig | GridConfig | BlocksConfig;
  created_at: string;
  updated_at: string;
}

// Layout 1: Pasillos > Estanterias > Posiciones > Niveles (01-A-03-2)
export interface AislesConfig {
  aisles: number;         // numero de pasillos
  shelves_per_aisle: number; // estanterias por pasillo (A, B, C...)
  positions_per_shelf: number; // posiciones por estanteria
  levels_per_position: number; // niveles de altura
}

// Layout 2: Zonas > Celdas (REC-001)
export interface ZonesConfig {
  zones: ZoneDefinition[];
}

export interface ZoneDefinition {
  code: string;   // REC, ALM, FRI, EXP
  name: string;   // Recepcion, Almacenaje, Frio, Expedicion
  cells: number;  // numero de celdas
}

// Layout 3: Grid Coordenadas X,Y,Z (2-3-2)
export interface GridConfig {
  rows: number;
  columns: number;
  levels: number;
}

// Layout 4: Bloques apilados (A-2-3)
export interface BlocksConfig {
  blocks: BlockDefinition[];
}

export interface BlockDefinition {
  code: string;   // A, B, C
  name: string;   // Materia Prima, Producto Terminado
  depth: number;  // profundidad
  height: number; // altura maxima
}

export interface Location {
  id: string;
  warehouse_id: string;
  code: string;       // 01-A-03-2, REC-001, 2-3-2, A-2-3
  label: string;      // descripcion legible
  occupied: boolean;
  created_at: string;
}

export type MemberRole = "manager" | "operario";

export interface WarehouseMember {
  id: string;
  warehouse_id: string;
  user_id: string;
  role: MemberRole;
  assigned_at: string;
  // joined from profiles
  user?: {
    full_name: string;
    email: string;
    role: string;
  };
}

export interface AddMemberDto {
  user_id: string;
  role?: MemberRole;
}

export interface CreateWarehouseDto {
  name: string;
  layout: WarehouseLayout;
  config: AislesConfig | ZonesConfig | GridConfig | BlocksConfig;
}

// --- Generadores de ubicaciones ---

export function generateLocations(layout: WarehouseLayout, config: CreateWarehouseDto["config"]): Omit<Location, "id" | "warehouse_id" | "created_at">[] {
  switch (layout) {
    case "aisles": return generateAisleLocations(config as AislesConfig);
    case "zones": return generateZoneLocations(config as ZonesConfig);
    case "grid": return generateGridLocations(config as GridConfig);
    case "blocks": return generateBlockLocations(config as BlocksConfig);
  }
}

function pad(n: number, len: number): string {
  return String(n).padStart(len, "0");
}

function shelfLetter(index: number): string {
  return String.fromCharCode(65 + index); // A, B, C...
}

function generateAisleLocations(config: AislesConfig) {
  const locations: Omit<Location, "id" | "warehouse_id" | "created_at">[] = [];

  for (let a = 1; a <= config.aisles; a++) {
    for (let s = 0; s < config.shelves_per_aisle; s++) {
      for (let p = 1; p <= config.positions_per_shelf; p++) {
        for (let l = 1; l <= config.levels_per_position; l++) {
          const code = `${pad(a, 2)}-${shelfLetter(s)}-${pad(p, 2)}-${l}`;
          const label = `Pasillo ${a}, Estanteria ${shelfLetter(s)}, Posicion ${p}, Nivel ${l}`;
          locations.push({ code, label, occupied: false });
        }
      }
    }
  }

  return locations;
}

function generateZoneLocations(config: ZonesConfig) {
  const locations: Omit<Location, "id" | "warehouse_id" | "created_at">[] = [];

  for (const zone of config.zones) {
    for (let c = 1; c <= zone.cells; c++) {
      const code = `${zone.code}-${pad(c, 3)}`;
      const label = `${zone.name}, Celda ${c}`;
      locations.push({ code, label, occupied: false });
    }
  }

  return locations;
}

function generateGridLocations(config: GridConfig) {
  const locations: Omit<Location, "id" | "warehouse_id" | "created_at">[] = [];

  for (let r = 1; r <= config.rows; r++) {
    for (let c = 1; c <= config.columns; c++) {
      for (let l = 1; l <= config.levels; l++) {
        const code = `${r}-${c}-${l}`;
        const label = `Fila ${r}, Columna ${c}, Nivel ${l}`;
        locations.push({ code, label, occupied: false });
      }
    }
  }

  return locations;
}

function generateBlockLocations(config: BlocksConfig) {
  const locations: Omit<Location, "id" | "warehouse_id" | "created_at">[] = [];

  for (const block of config.blocks) {
    for (let d = 1; d <= block.depth; d++) {
      for (let h = 1; h <= block.height; h++) {
        const code = `${block.code}-${d}-${h}`;
        const label = `${block.name}, Profundidad ${d}, Altura ${h}`;
        locations.push({ code, label, occupied: false });
      }
    }
  }

  return locations;
}
