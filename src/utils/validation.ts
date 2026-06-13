import dayjs from 'dayjs';
import type { Project, House, SaleRecord, PaymentSchedule } from '@/types';

export function validateProject(project: Partial<Project>): string[] {
  const errors: string[] = [];

  if (!project.name || project.name.trim() === '') {
    errors.push('项目名称不能为空');
  }

  if (!project.address || project.address.trim() === '') {
    errors.push('项目地址不能为空');
  }

  if (project.totalHouses !== undefined) {
    if (!isNumeric(project.totalHouses) || project.totalHouses <= 0) {
      errors.push('总房源数必须是大于0的数字');
    }
  }

  if (project.openDate !== undefined) {
    if (!isDateString(project.openDate)) {
      errors.push('开盘日期格式不正确');
    }
  }

  if (project.targetSellThroughRate !== undefined) {
    if (
      !isNumeric(project.targetSellThroughRate) ||
      project.targetSellThroughRate < 0 ||
      project.targetSellThroughRate > 1
    ) {
      errors.push('目标去化率必须在0到1之间');
    }
  }

  if (project.monthlyTarget !== undefined) {
    if (!isNumeric(project.monthlyTarget) || project.monthlyTarget < 0) {
      errors.push('月度目标必须是大于等于0的数字');
    }
  }

  return errors;
}

export function validateHouse(house: Partial<House>): string[] {
  const errors: string[] = [];

  if (!house.buildingId || house.buildingId.trim() === '') {
    errors.push('楼栋ID不能为空');
  }

  if (!house.unitTypeId || house.unitTypeId.trim() === '') {
    errors.push('户型ID不能为空');
  }

  if (!house.roomNumber || house.roomNumber.trim() === '') {
    errors.push('房间号不能为空');
  }

  if (house.floor !== undefined) {
    if (!isNumeric(house.floor) || house.floor <= 0) {
      errors.push('楼层必须是大于0的数字');
    }
  }

  if (house.listPrice !== undefined) {
    if (!isNumeric(house.listPrice) || house.listPrice <= 0) {
      errors.push('挂牌价必须是大于0的数字');
    }
  }

  if (house.actualPrice !== undefined) {
    if (!isNumeric(house.actualPrice) || house.actualPrice <= 0) {
      errors.push('实际成交价必须是大于0的数字');
    }
  }

  return errors;
}

export function validateSaleRecord(record: Partial<SaleRecord>): string[] {
  const errors: string[] = [];

  if (!record.houseId || record.houseId.trim() === '') {
    errors.push('房源ID不能为空');
  }

  if (!record.customerId || record.customerId.trim() === '') {
    errors.push('客户ID不能为空');
  }

  if (!record.subscribeDate) {
    errors.push('认购日期不能为空');
  } else if (!isDateString(record.subscribeDate)) {
    errors.push('认购日期格式不正确');
  }

  if (record.signDate !== undefined && record.signDate !== '') {
    if (!isDateString(record.signDate)) {
      errors.push('签约日期格式不正确');
    }
  }

  if (record.totalPrice !== undefined) {
    if (!isNumeric(record.totalPrice) || record.totalPrice <= 0) {
      errors.push('总价必须是大于0的数字');
    }
  }

  if (record.discountRate !== undefined) {
    if (
      !isNumeric(record.discountRate) ||
      record.discountRate < 0 ||
      record.discountRate > 1
    ) {
      errors.push('折扣率必须在0到1之间');
    }
  }

  if (!record.salesperson || record.salesperson.trim() === '') {
    errors.push('销售人员不能为空');
  }

  return errors;
}

export function validatePaymentSchedule(schedule: Partial<PaymentSchedule>): string[] {
  const errors: string[] = [];

  if (!schedule.saleRecordId || schedule.saleRecordId.trim() === '') {
    errors.push('销售记录ID不能为空');
  }

  if (!schedule.stage) {
    errors.push('付款阶段不能为空');
  }

  if (schedule.amount !== undefined) {
    if (!isNumeric(schedule.amount) || schedule.amount <= 0) {
      errors.push('付款金额必须是大于0的数字');
    }
  }

  if (!schedule.dueDate) {
    errors.push('到期日期不能为空');
  } else if (!isDateString(schedule.dueDate)) {
    errors.push('到期日期格式不正确');
  }

  if (schedule.actualDate !== undefined && schedule.actualDate !== '') {
    if (!isDateString(schedule.actualDate)) {
      errors.push('实际付款日期格式不正确');
    }
  }

  return errors;
}

export function isNumeric(value: unknown): value is number {
  return typeof value === 'number' && isFinite(value);
}

export function isDateString(value: string): boolean {
  if (!value || typeof value !== 'string') {
    return false;
  }
  return dayjs(value).isValid();
}

export function isPhoneNumber(value: string): boolean {
  if (!value || typeof value !== 'string') {
    return false;
  }
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(value);
}
