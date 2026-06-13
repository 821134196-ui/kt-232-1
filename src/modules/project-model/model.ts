import type {
  DataSource,
  Project,
  Building,
  UnitType,
  House,
  InventoryStats,
} from '@/types';
import { HouseStatus } from '@/types';
import type {
  ProjectFilter,
  BuildingStatsItem,
  UnitTypeStatsItem,
  FloorStatsItem,
  FloorHeatmap,
} from './types';

export class ProjectModel {
  private data: DataSource;

  constructor(data: DataSource) {
    this.data = data;
  }

  getProjects(): Project[] {
    return this.data.projects;
  }

  getProjectById(id: string): Project | undefined {
    return this.data.projects.find((project) => project.id === id);
  }

  getBuildings(projectId?: string): Building[] {
    if (!projectId) {
      return this.data.buildings;
    }
    return this.data.buildings.filter((building) => building.projectId === projectId);
  }

  getBuildingById(id: string): Building | undefined {
    return this.data.buildings.find((building) => building.id === id);
  }

  getUnitTypes(projectId?: string, buildingId?: string): UnitType[] {
    let unitTypes = this.data.unitTypes;
    if (projectId) {
      unitTypes = unitTypes.filter((ut) => ut.projectId === projectId);
    }
    if (buildingId) {
      unitTypes = unitTypes.filter((ut) => ut.buildingId === buildingId);
    }
    return unitTypes;
  }

  getUnitTypeById(id: string): UnitType | undefined {
    return this.data.unitTypes.find((unitType) => unitType.id === id);
  }

  getHouses(filter: ProjectFilter = {}): House[] {
    let houses = this.data.houses;

    if (filter.buildingId) {
      houses = houses.filter((house) => house.buildingId === filter.buildingId);
    }

    if (filter.unitTypeId) {
      houses = houses.filter((house) => house.unitTypeId === filter.unitTypeId);
    }

    if (filter.floor !== undefined) {
      houses = houses.filter((house) => house.floor === filter.floor);
    }

    if (filter.projectId) {
      const buildingIds = this.data.buildings
        .filter((b) => b.projectId === filter.projectId)
        .map((b) => b.id);
      houses = houses.filter((house) => buildingIds.includes(house.buildingId));
    }

    return houses;
  }

  getHouseById(id: string): House | undefined {
    return this.data.houses.find((house) => house.id === id);
  }

  getInventoryStats(filter: ProjectFilter = {}): InventoryStats {
    const houses = this.getHouses(filter);
    const soldStatuses: HouseStatus[] = [HouseStatus.SOLD, HouseStatus.SIGNED];

    const total = houses.length;
    const available = houses.filter((h) => h.status === HouseStatus.AVAILABLE).length;
    const locked = houses.filter((h) => h.status === HouseStatus.LOCKED).length;
    const subscribed = houses.filter((h) => h.status === HouseStatus.SUBSCRIBED).length;
    const signed = houses.filter((h) => h.status === HouseStatus.SIGNED).length;
    const sold = houses.filter((h) => h.status === HouseStatus.SOLD).length;
    const soldOrSigned = houses.filter((h) => soldStatuses.includes(h.status)).length;

    const sellThroughRate = total > 0 ? soldOrSigned / total : 0;

    return {
      total,
      available,
      locked,
      subscribed,
      signed,
      sold,
      sellThroughRate,
    };
  }

  getBuildingStats(projectId?: string): BuildingStatsItem[] {
    const buildings = this.getBuildings(projectId);
    const soldStatuses: HouseStatus[] = [HouseStatus.SOLD, HouseStatus.SIGNED];

    return buildings.map((building) => {
      const houses = this.getHouses({ buildingId: building.id });
      const total = houses.length;
      const sold = houses.filter((h) => soldStatuses.includes(h.status)).length;
      const available = houses.filter((h) => h.status === HouseStatus.AVAILABLE).length;
      const rate = total > 0 ? sold / total : 0;

      return {
        buildingId: building.id,
        buildingName: building.name,
        total,
        sold,
        available,
        rate,
      };
    });
  }

  getUnitTypeStats(filter: ProjectFilter = {}): UnitTypeStatsItem[] {
    const houses = this.getHouses(filter);
    const unitTypeMap = new Map<string, House[]>();

    for (const house of houses) {
      if (!unitTypeMap.has(house.unitTypeId)) {
        unitTypeMap.set(house.unitTypeId, []);
      }
      unitTypeMap.get(house.unitTypeId)!.push(house);
    }

    const soldStatuses: HouseStatus[] = [HouseStatus.SOLD, HouseStatus.SIGNED];
    const result: UnitTypeStatsItem[] = [];

    for (const [unitTypeId, unitHouses] of unitTypeMap) {
      const unitType = this.getUnitTypeById(unitTypeId);
      if (!unitType) continue;

      const total = unitHouses.length;
      const sold = unitHouses.filter((h) => soldStatuses.includes(h.status)).length;
      const available = unitHouses.filter((h) => h.status === HouseStatus.AVAILABLE).length;
      const rate = total > 0 ? sold / total : 0;
      const area = unitType.area;

      const pricedHouses = unitHouses.filter((h) => h.actualPrice !== undefined || h.listPrice !== undefined);
      const totalPrice = pricedHouses.reduce((sum, h) => sum + (h.actualPrice ?? h.listPrice), 0);
      const avgPrice = pricedHouses.length > 0 ? totalPrice / pricedHouses.length : 0;

      result.push({
        unitTypeId,
        unitTypeName: unitType.name,
        total,
        sold,
        available,
        rate,
        area,
        avgPrice,
      });
    }

    return result;
  }

  getFloorStats(buildingId: string): FloorStatsItem[] {
    const houses = this.getHouses({ buildingId });
    const floorMap = new Map<number, House[]>();

    for (const house of houses) {
      if (!floorMap.has(house.floor)) {
        floorMap.set(house.floor, []);
      }
      floorMap.get(house.floor)!.push(house);
    }

    const soldStatuses: HouseStatus[] = [HouseStatus.SOLD, HouseStatus.SIGNED];
    const result: FloorStatsItem[] = [];

    for (const [floor, floorHouses] of floorMap) {
      const total = floorHouses.length;
      const sold = floorHouses.filter((h) => soldStatuses.includes(h.status)).length;
      const rate = total > 0 ? sold / total : 0;

      result.push({
        floor,
        total,
        sold,
        rate,
      });
    }

    return result.sort((a, b) => a.floor - b.floor);
  }

  getBuildingHeatmap(buildingId: string): FloorHeatmap[] {
    const houses = this.getHouses({ buildingId });
    const floorMap = new Map<number, House[]>();

    for (const house of houses) {
      if (!floorMap.has(house.floor)) {
        floorMap.set(house.floor, []);
      }
      floorMap.get(house.floor)!.push(house);
    }

    const result: FloorHeatmap[] = [];

    for (const [floor, floorHouses] of floorMap) {
      const units = floorHouses
        .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber))
        .map((house) => ({
          houseId: house.id,
          roomNumber: house.roomNumber,
          unitTypeId: house.unitTypeId,
          status: house.status,
          price: house.actualPrice ?? house.listPrice,
        }));

      result.push({
        floor,
        units,
      });
    }

    return result.sort((a, b) => a.floor - b.floor);
  }
}
