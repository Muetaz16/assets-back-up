SELECT "accountCode", name, encode(name::bytea, 'hex') FROM "AssetCategory" WHERE "accountCode" = '11121';
