import type { DataSource } from '@/types';
import { ProjectModel } from './model';

export * from './types';
export { ProjectModel };

export function createProjectModel(data: DataSource): ProjectModel {
  return new ProjectModel(data);
}
