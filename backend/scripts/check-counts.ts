import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const models = [
    'ITUser', 'Group', 'Department', 'Unit', 'Employee', 'EvaluationPeriod', 
    'TimeRecord', 'HREvaluation', 'UnitEvaluation', 'DepartmentEvaluation', 
    'DirectorEvaluation', 'PersonnelEvaluation', 'PayrollResult', 'LeaveRequest', 
    'StaffTask', 'Announcement', 'Notification', 'AssetRequest', 'SupportTicket', 
    'Asset', 'AssetAssignment', 'AssetCategory', 'AssetPreparation', 'AuditLog', 
    'Company', 'ContractHistory', 'DispatchItem', 'DispatchOrder', 'Document', 
    'DocumentType', 'MaintenanceLog', 'Office', 'RequestItem', 'StoreItem', 
    'StoreOrder', 'Vehicle'
  ];

  const results: any = {};
  for (const model of models) {
    const prismaModel = model.charAt(0).toLowerCase() + model.slice(1);
    try {
      if ((prisma as any)[prismaModel]) {
        results[model] = await (prisma as any)[prismaModel].count();
      } else {
        results[model] = "Not in Client";
      }
    } catch (e) {
      results[model] = "Error";
    }
  }

  console.log(JSON.stringify(results, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
