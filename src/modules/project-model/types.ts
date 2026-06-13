import type { Project, Building, UnitType, House } from '@/types';

export interface ProjectFilter {
  projectId?: string;
  buildingId?: string;
  unitTypeId?: string;
  floor?: number;
}

export interface BuildingStatsItem {
  buildingId: string;
  buildingName: string;
  total: number;
  sold: number;
  available: number;
  rate: number;
}

export interface UnitTypeStatsItem {
  unitTypeId: string;
  unitTypeName: string;
  total: number;
  sold: number;
  available: number;
  rate: number;
  area: number;
  avgPrice: number;
}

export interface FloorStatsItem {
  floor: number;
  total: number;
  sold: number;
  rate: number;
}

export interface HeatmapUnit {
  houseId: string;
  roomNumber: string;
  unitTypeId: string;
  status: House['status'];
  price: number;
}

export interface FloorHeatmap {
  floor: number;
  units: HeatmapUnit[];
}

export type {
  Project,
  Building,
  UnitType,
  House,
};
