SELECT 'Employee' as table_name, count(*) FROM "Employee"
UNION ALL
SELECT 'AssetAssignment', count(*) FROM "AssetAssignment";
