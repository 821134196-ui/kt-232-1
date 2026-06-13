import fs from 'fs';
import path from 'path';

const mockDir = path.join(process.cwd(), 'public', 'mock');

const generateId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const randomDate = (start, end) => {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
};

const formatDate = (date) => date.toISOString().split('T')[0];

const today = new Date();
const sixMonthsAgo = new Date(today);
sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

const projects = [
  {
    id: 'proj_001',
    name: '滨江壹号',
    address: '上海市浦东新区滨江大道888号',
    totalHouses: 0,
    openDate: '2025-06-01',
    targetSellThroughRate: 0.8,
    monthlyTarget: 30
  },
  {
    id: 'proj_002',
    name: '中央公园',
    address: '上海市徐汇区中央公园路666号',
    totalHouses: 0,
    openDate: '2025-08-01',
    targetSellThroughRate: 0.75,
    monthlyTarget: 25
  }
];

const buildings = [];
const unitTypes = [];
const houses = [];
const customers = [];
const channels = [
  { id: 'chan_001', name: '线上广告', type: 'ONLINE', cost: 150000 },
  { id: 'chan_002', name: '线下门店', type: 'OFFLINE', cost: 200000 },
  { id: 'chan_003', name: '中介渠道', type: 'AGENT', cost: 250000 },
  { id: 'chan_004', name: '老带新', type: 'REFERRAL', cost: 80000 },
  { id: 'chan_005', name: '拓客活动', type: 'OTHER', cost: 120000 },
  { id: 'chan_006', name: '自然来访', type: 'OTHER', cost: 50000 }
];
const saleRecords = [];
const paymentSchedules = [];
const competitors = [
  {
    id: 'comp_001',
    name: '江景华府',
    distance: 1.2,
    totalHouses: 600,
    soldHouses: 420,
    avgPrice: 42000,
    openDate: '2025-05-01'
  },
  {
    id: 'comp_002',
    name: '城市之星',
    distance: 2.5,
    totalHouses: 450,
    soldHouses: 310,
    avgPrice: 38000,
    openDate: '2025-07-15'
  },
  {
    id: 'comp_003',
    name: '绿洲花园',
    distance: 3.8,
    totalHouses: 520,
    soldHouses: 280,
    avgPrice: 35000,
    openDate: '2025-09-01'
  }
];

const unitTypeConfigs = [
  { name: '精致一居', bedrooms: 1, bathrooms: 1, areaRange: [80, 95], priceRange: [28000, 32000], totalUnits: 30 },
  { name: '舒适两居', bedrooms: 2, bathrooms: 2, areaRange: [95, 115], priceRange: [30000, 35000], totalUnits: 40 },
  { name: '经典三居', bedrooms: 3, bathrooms: 2, areaRange: [120, 145], priceRange: [35000, 42000], totalUnits: 50 },
  { name: '豪华四居', bedrooms: 4, bathrooms: 3, areaRange: [150, 180], priceRange: [42000, 50000], totalUnits: 25 },
  { name: '顶层复式', bedrooms: 5, bathrooms: 4, areaRange: [180, 220], priceRange: [48000, 55000], totalUnits: 10 }
];

const buildingNames = ['1号楼', '2号楼', '3号楼', '5号楼', '6号楼', '7号楼', '8号楼', '9号楼', '10号楼', '11号楼'];

projects.forEach((project, projIndex) => {
  const buildingCount = projIndex === 0 ? 5 : 4;
  for (let b = 0; b < buildingCount; b++) {
    const floors = 20 + Math.floor(Math.random() * 11);
    const unitsPerFloor = 2 + Math.floor(Math.random() * 3);
    const building = {
      id: `build_${project.id}_${b + 1}`,
      projectId: project.id,
      name: buildingNames[b],
      floors,
      totalUnits: floors * unitsPerFloor,
      unitsPerFloor
    };
    buildings.push(building);
    project.totalHouses += building.totalUnits;
  }

  const unitTypeCount = 4 + Math.floor(Math.random() * 2);
  const selectedTypes = unitTypeConfigs.slice(0, unitTypeCount);
  selectedTypes.forEach((config, t) => {
    const area = config.areaRange[0] + Math.floor(Math.random() * (config.areaRange[1] - config.areaRange[0]));
    const listPrice = config.priceRange[0] + Math.floor(Math.random() * (config.priceRange[1] - config.priceRange[0]));
    const unitType = {
      id: `ut_${project.id}_${t + 1}`,
      projectId: project.id,
      name: config.name,
      bedrooms: config.bedrooms,
      bathrooms: config.bathrooms,
      area,
      listPrice,
      totalUnits: config.totalUnits
    };
    unitTypes.push(unitType);
  });

  const projectBuildings = buildings.filter(b => b.projectId === project.id);
  const projectUnitTypes = unitTypes.filter(u => u.projectId === project.id);

  projectBuildings.forEach(building => {
    for (let floor = 1; floor <= building.floors; floor++) {
      for (let unit = 1; unit <= building.unitsPerFloor; unit++) {
        const roomNumber = `${floor.toString().padStart(2, '0')}${unit.toString().padStart(2, '0')}`;
        const unitTypeIndex = Math.floor(Math.random() * projectUnitTypes.length);
        const unitType = projectUnitTypes[unitTypeIndex];
        
        let status;
        const rand = Math.random();
        if (rand < 0.6) {
          status = 'SOLD';
        } else if (rand < 0.85) {
          status = 'AVAILABLE';
        } else if (rand < 0.95) {
          status = 'LOCKED';
        } else {
          status = 'SUBSCRIBED';
        }

        const floorFactor = 1 + (floor - 1) * 0.003;
        const listPrice = Math.round(unitType.listPrice * floorFactor);
        const actualPrice = status === 'SOLD' ? Math.round(listPrice * (0.9 + Math.random() * 0.09)) : undefined;

        houses.push({
          id: `house_${building.id}_${roomNumber}`,
          buildingId: building.id,
          unitTypeId: unitType.id,
          roomNumber,
          floor,
          status,
          listPrice,
          actualPrice
        });
      }
    }
  });
});

const firstNames = ['张', '李', '王', '刘', '陈', '杨', '黄', '赵', '周', '吴', '徐', '孙', '马', '朱', '胡', '郭', '何', '高', '林', '罗'];
const lastNames = ['伟', '芳', '娜', '敏', '静', '强', '磊', '军', '洋', '勇', '艳', '杰', '娟', '涛', '明', '华', '平', '辉', '鹏', '超'];
const salespersons = ['李明', '王芳', '张伟', '刘洋', '陈静', '杨帆', '黄磊', '赵敏', '周杰', '吴涛'];

for (let i = 0; i < 250; i++) {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  const budgetMin = 150 + Math.floor(Math.random() * 300);
  const budgetMax = budgetMin + 100 + Math.floor(Math.random() * 350);
  const channelIndex = Math.floor(Math.random() * channels.length);
  const visitDate = randomDate(sixMonthsAgo, today);

  customers.push({
    id: `cust_${(i + 1).toString().padStart(4, '0')}`,
    name: `${firstName}${lastName}`,
    phone: `1${3 + Math.floor(Math.random() * 6)}${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`,
    channelId: channels[channelIndex].id,
    budgetMin: budgetMin * 10000,
    budgetMax: budgetMax * 10000,
    preferredArea: 80 + Math.floor(Math.random() * 120),
    visitDate: formatDate(visitDate),
    intentionLevel: 1 + Math.floor(Math.random() * 5)
  });
}

const soldHouses = houses.filter(h => h.status === 'SOLD');
const subscribedHouses = houses.filter(h => h.status === 'SUBSCRIBED');
const allSaleHouses = [...soldHouses, ...subscribedHouses];

const unitTypeSellRates = {};
unitTypes.forEach(ut => {
  if (ut.bedrooms === 3) {
    unitTypeSellRates[ut.id] = 0.75;
  } else if (ut.bedrooms >= 4) {
    unitTypeSellRates[ut.id] = 0.65;
  } else if (ut.bedrooms === 2) {
    unitTypeSellRates[ut.id] = 0.55;
  } else {
    unitTypeSellRates[ut.id] = 0.35;
  }
});

allSaleHouses.forEach((house, index) => {
  const customer = customers[index % customers.length];
  const subscribeDate = randomDate(sixMonthsAgo, today);
  const signDate = house.status === 'SOLD' 
    ? new Date(subscribeDate.getTime() + (7 + Math.random() * 30) * 24 * 60 * 60 * 1000)
    : undefined;
  
  let discountRate;
  const drand = Math.random();
  if (drand < 0.1) {
    discountRate = 0.88 + Math.random() * 0.02;
  } else if (drand < 0.7) {
    discountRate = 0.95 + Math.random() * 0.04;
  } else {
    discountRate = 0.99 + Math.random() * 0.01;
  }
  discountRate = Math.round(discountRate * 100) / 100;

  const totalPrice = Math.round(house.listPrice * unitTypes.find(u => u.id === house.unitTypeId).area * discountRate);

  let status;
  if (house.status === 'SUBSCRIBED') {
    status = 'SUBSCRIBED';
  } else {
    const srand = Math.random();
    if (srand < 0.3) {
      status = 'FULLY_PAID';
    } else if (srand < 0.7) {
      status = 'PARTIAL_PAID';
    } else {
      status = 'SIGNED';
    }
  }

  const saleRecord = {
    id: `sale_${(index + 1).toString().padStart(5, '0')}`,
    houseId: house.id,
    customerId: customer.id,
    subscribeDate: formatDate(subscribeDate),
    signDate: signDate ? formatDate(signDate) : undefined,
    totalPrice,
    discountRate,
    status,
    salesperson: salespersons[Math.floor(Math.random() * salespersons.length)]
  };
  saleRecords.push(saleRecord);

  const stages = [
    { stage: 'EARNEST', percent: 0.05, daysAfterSubscribe: 0 },
    { stage: 'DOWN_PAYMENT', percent: 0.25, daysAfterSign: 7 },
    { stage: 'INSTALLMENT_1', percent: 0.2, daysAfterSign: 90 },
    { stage: 'INSTALLMENT_2', percent: 0.2, daysAfterSign: 180 },
    { stage: 'MORTGAGE', percent: 0.3, daysAfterSign: 60 }
  ];

  stages.forEach((stage, sIndex) => {
    let dueDate;
    if (stage.daysAfterSubscribe !== undefined) {
      dueDate = new Date(subscribeDate.getTime() + stage.daysAfterSubscribe * 24 * 60 * 60 * 1000);
    } else if (stage.daysAfterSign !== undefined && signDate) {
      dueDate = new Date(signDate.getTime() + stage.daysAfterSign * 24 * 60 * 60 * 1000);
    } else {
      dueDate = new Date(subscribeDate.getTime() + (30 + sIndex * 60) * 24 * 60 * 60 * 1000);
    }

    let paymentStatus;
    let actualDate;
    
    if (status === 'FULLY_PAID' || (status === 'PARTIAL_PAID' && sIndex < 3)) {
      paymentStatus = 'PAID';
      actualDate = new Date(dueDate.getTime() - Math.random() * 7 * 24 * 60 * 60 * 1000);
    } else if (status === 'SIGNED' && sIndex <= 1) {
      paymentStatus = 'PAID';
      actualDate = new Date(dueDate.getTime() - Math.random() * 3 * 24 * 60 * 60 * 1000);
    } else if (status === 'SUBSCRIBED' && sIndex === 0) {
      paymentStatus = 'PAID';
      actualDate = new Date(dueDate.getTime());
    } else if (dueDate < today && Math.random() < 0.15) {
      paymentStatus = 'OVERDUE';
    } else {
      paymentStatus = 'PENDING';
    }

    paymentSchedules.push({
      id: `pay_${saleRecord.id}_${sIndex + 1}`,
      saleRecordId: saleRecord.id,
      stage: stage.stage,
      amount: Math.round(totalPrice * stage.percent),
      dueDate: formatDate(dueDate),
      actualDate: actualDate ? formatDate(actualDate) : undefined,
      status: paymentStatus
    });
  });
});

fs.writeFileSync(path.join(mockDir, 'projects.json'), JSON.stringify(projects, null, 2));
fs.writeFileSync(path.join(mockDir, 'buildings.json'), JSON.stringify(buildings, null, 2));
fs.writeFileSync(path.join(mockDir, 'unitTypes.json'), JSON.stringify(unitTypes, null, 2));
fs.writeFileSync(path.join(mockDir, 'houses.json'), JSON.stringify(houses, null, 2));
fs.writeFileSync(path.join(mockDir, 'customers.json'), JSON.stringify(customers, null, 2));
fs.writeFileSync(path.join(mockDir, 'channels.json'), JSON.stringify(channels, null, 2));
fs.writeFileSync(path.join(mockDir, 'saleRecords.json'), JSON.stringify(saleRecords, null, 2));
fs.writeFileSync(path.join(mockDir, 'paymentSchedules.json'), JSON.stringify(paymentSchedules, null, 2));
fs.writeFileSync(path.join(mockDir, 'competitors.json'), JSON.stringify(competitors, null, 2));

console.log('Mock data generated successfully!');
console.log(`Projects: ${projects.length}`);
console.log(`Buildings: ${buildings.length}`);
console.log(`UnitTypes: ${unitTypes.length}`);
console.log(`Houses: ${houses.length}`);
console.log(`Customers: ${customers.length}`);
console.log(`Channels: ${channels.length}`);
console.log(`SaleRecords: ${saleRecords.length}`);
console.log(`PaymentSchedules: ${paymentSchedules.length}`);
console.log(`Competitors: ${competitors.length}`);
