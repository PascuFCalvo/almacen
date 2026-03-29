import {
  generateLocations,
  AislesConfig,
  ZonesConfig,
  GridConfig,
  BlocksConfig,
} from "./warehouses.model";

describe("generateLocations", () => {
  describe("aisles layout", () => {
    it("debe generar ubicaciones con formato 01-A-01-1", () => {
      const config: AislesConfig = {
        aisles: 2,
        shelves_per_aisle: 2,
        positions_per_shelf: 2,
        levels_per_position: 2,
      };

      const locations = generateLocations("aisles", config);

      expect(locations).toHaveLength(2 * 2 * 2 * 2); // 16
      expect(locations[0].code).toBe("01-A-01-1");
      expect(locations[0].label).toBe("Pasillo 1, Estanteria A, Posicion 1, Nivel 1");
      expect(locations[0].occupied).toBe(false);
    });

    it("debe generar el ultimo codigo correctamente", () => {
      const config: AislesConfig = {
        aisles: 3,
        shelves_per_aisle: 3,
        positions_per_shelf: 5,
        levels_per_position: 4,
      };

      const locations = generateLocations("aisles", config);
      const last = locations[locations.length - 1];

      expect(last.code).toBe("03-C-05-4");
      expect(locations).toHaveLength(3 * 3 * 5 * 4); // 180
    });
  });

  describe("zones layout", () => {
    it("debe generar ubicaciones con formato ZON-001", () => {
      const config: ZonesConfig = {
        zones: [
          { code: "REC", name: "Recepcion", cells: 3 },
          { code: "FRI", name: "Frio", cells: 2 },
        ],
      };

      const locations = generateLocations("zones", config);

      expect(locations).toHaveLength(5);
      expect(locations[0].code).toBe("REC-001");
      expect(locations[0].label).toBe("Recepcion, Celda 1");
      expect(locations[3].code).toBe("FRI-001");
      expect(locations[4].code).toBe("FRI-002");
    });
  });

  describe("grid layout", () => {
    it("debe generar ubicaciones con formato fila-col-nivel", () => {
      const config: GridConfig = {
        rows: 2,
        columns: 3,
        levels: 2,
      };

      const locations = generateLocations("grid", config);

      expect(locations).toHaveLength(2 * 3 * 2); // 12
      expect(locations[0].code).toBe("1-1-1");
      expect(locations[0].label).toBe("Fila 1, Columna 1, Nivel 1");
      expect(locations[locations.length - 1].code).toBe("2-3-2");
    });
  });

  describe("blocks layout", () => {
    it("debe generar ubicaciones con formato BLOQUE-prof-alt", () => {
      const config: BlocksConfig = {
        blocks: [
          { code: "A", name: "Materia Prima", depth: 3, height: 2 },
          { code: "B", name: "Producto Terminado", depth: 2, height: 3 },
        ],
      };

      const locations = generateLocations("blocks", config);

      expect(locations).toHaveLength(3 * 2 + 2 * 3); // 12
      expect(locations[0].code).toBe("A-1-1");
      expect(locations[0].label).toBe("Materia Prima, Profundidad 1, Altura 1");
      expect(locations[5].code).toBe("A-3-2");
      expect(locations[6].code).toBe("B-1-1");
      expect(locations[6].label).toBe("Producto Terminado, Profundidad 1, Altura 1");
    });
  });
});
