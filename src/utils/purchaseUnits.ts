import type {
  BaseMeasurementUnit,
  DairyProduct,
  FarmerPurchaseCategory,
  FarmerPurchaseUnit,
  ProductMeasurementType,
} from '../types/erp';

export const PRODUCT_MEASUREMENT_TYPES: ProductMeasurementType[] = [
  'Solid',
  'Liquid',
  'Packaged',
  'Other',
];

export const BASE_MEASUREMENT_UNITS: BaseMeasurementUnit[] = ['KG', 'Litre', 'Unit'];

export const ALL_PURCHASE_UNITS: FarmerPurchaseUnit[] = [
  'Bag',
  'KG',
  'Packet',
  'Litre',
  'Bottle',
  'Can',
  'Unit',
];

export interface ProductUnitConfig {
  name: string;
  productType: ProductMeasurementType;
  baseUnit: BaseMeasurementUnit;
  purchaseUnit: FarmerPurchaseUnit;
  allowedUnits?: FarmerPurchaseUnit[];
  packageSize?: number;
  packageSizeUnit?: BaseMeasurementUnit;
  unitPrice: number;
  stockUnit?: DairyProduct['unit'];
}

export interface StockConversionResult {
  valid: boolean;
  error?: string;
  convertedBaseQty?: number;
  convertedBaseUnit?: BaseMeasurementUnit;
  conversionApplied: boolean;
  packageQtyDelta: number;
}

export const roundCurrency = (value: number): number =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100;

export const roundQty = (value: number): number =>
  Math.round((Number(value || 0) + Number.EPSILON) * 10000) / 10000;

/**
 * Decimal-safe line total calculation using integer-scaled arithmetic.
 */
export const calcLineTotal = (quantity: number, unitPrice: number): number => {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) return 0;
  const scaledQty = Math.round(quantity * 10000);
  const scaledPrice = Math.round(unitPrice * 100);
  return roundCurrency((scaledQty * scaledPrice) / 1000000);
};

export const mapDairyUnitToPurchaseUnit = (
  unit?: DairyProduct['unit']
): FarmerPurchaseUnit => {
  if (unit === 'Bag') return 'Bag';
  if (unit === 'Kg') return 'KG';
  if (unit === 'Pack' || unit === 'Packet') return 'Packet';
  if (unit === 'Litre') return 'Litre';
  if (unit === 'Bottle') return 'Bottle';
  if (unit === 'Can') return 'Can';
  return 'Unit';
};

export const mapPurchaseUnitToDairyUnit = (
  unit: FarmerPurchaseUnit
): DairyProduct['unit'] => {
  if (unit === 'KG') return 'Kg';
  if (unit === 'Bag') return 'Bag';
  if (unit === 'Packet') return 'Packet';
  if (unit === 'Litre') return 'Litre';
  if (unit === 'Bottle') return 'Bottle';
  if (unit === 'Can') return 'Can';
  return 'Unit';
};

export const isDirectBaseMatch = (
  unit: FarmerPurchaseUnit,
  baseUnit: BaseMeasurementUnit
): boolean => unit === baseUnit;

/**
 * Prevents incompatible cross-dimension conversions (e.g. KG <-> Litre).
 */
export const areUnitsDimensionCompatible = (
  unitA: BaseMeasurementUnit | FarmerPurchaseUnit,
  unitB: BaseMeasurementUnit | FarmerPurchaseUnit
): boolean => {
  const isWeight = (u: string) => u === 'KG';
  const isVolume = (u: string) => u === 'Litre';
  if ((isWeight(unitA) && isVolume(unitB)) || (isVolume(unitA) && isWeight(unitB))) {
    return false;
  }
  return true;
};

/**
 * Returns which purchase units are valid candidates to configure for a product type.
 */
export const getConfigurableUnitsForProduct = (
  productType: ProductMeasurementType,
  baseUnit: BaseMeasurementUnit,
  packageSizeUnit?: BaseMeasurementUnit
): FarmerPurchaseUnit[] => {
  if (productType === 'Liquid') {
    const units: FarmerPurchaseUnit[] = ['Bottle', 'Litre', 'Can', 'Unit'];
    // Only allow packaging weight units if explicitly configured as KG packaging
    if (packageSizeUnit === 'KG') {
      units.push('Bag', 'Packet');
    }
    return units;
  }

  if (productType === 'Solid') {
    return ['Bag', 'KG', 'Packet', 'Unit'];
  }

  if (productType === 'Packaged') {
    if (baseUnit === 'Litre') {
      return ['Packet', 'Bottle', 'Litre', 'Can', 'Unit'];
    }
    if (baseUnit === 'KG') {
      return ['Packet', 'Bag', 'KG', 'Unit'];
    }
    return ['Packet', 'Bag', 'Bottle', 'Unit'];
  }

  // Other
  if (baseUnit === 'Litre') {
    return ['Litre', 'Bottle', 'Can', 'Packet', 'Unit'];
  }
  if (baseUnit === 'KG') {
    return ['KG', 'Bag', 'Packet', 'Unit'];
  }
  return ['Unit', 'Packet', 'Bag', 'Bottle', 'Can', 'KG', 'Litre'];
};

/**
 * Validates a product's unit & packaging configuration before saving.
 */
export const validateProductUnitConfig = (config: {
  name: string;
  productType: ProductMeasurementType;
  baseUnit: BaseMeasurementUnit;
  purchaseUnit: FarmerPurchaseUnit;
  allowedUnits?: FarmerPurchaseUnit[];
  packageSize?: number;
  packageSizeUnit?: BaseMeasurementUnit;
  purchasePrice: number;
}): { valid: boolean; error?: string } => {
  if (!config.name.trim()) {
    return { valid: false, error: 'Product name is required.' };
  }
  if (!Number.isFinite(config.purchasePrice) || config.purchasePrice < 0) {
    return { valid: false, error: 'Purchase price cannot be negative.' };
  }

  if (config.productType === 'Liquid' && config.baseUnit === 'KG') {
    return {
      valid: false,
      error: 'Liquid products cannot use KG as their base measurement unit.',
    };
  }

  if (config.productType === 'Solid' && config.baseUnit === 'Litre') {
    return {
      valid: false,
      error: 'Solid / weight-based products cannot use Litre as their base measurement unit.',
    };
  }

  if (
    config.productType === 'Liquid' &&
    (config.purchaseUnit === 'KG' || config.purchaseUnit === 'Bag') &&
    config.packageSizeUnit !== 'KG'
  ) {
    return {
      valid: false,
      error: `Purchase unit "${config.purchaseUnit}" is incompatible with a Liquid product unless weight packaging is explicitly configured.`,
    };
  }

  if (
    config.productType === 'Solid' &&
    (config.purchaseUnit === 'Litre' || config.purchaseUnit === 'Bottle' || config.purchaseUnit === 'Can')
  ) {
    return {
      valid: false,
      error: `Purchase unit "${config.purchaseUnit}" is incompatible with a Solid / weight-based product.`,
    };
  }

  if (config.packageSize !== undefined && config.packageSize !== null) {
    if (Number.isNaN(config.packageSize) || config.packageSize <= 0) {
      return { valid: false, error: 'Package size must be greater than zero when provided.' };
    }
    if (!config.packageSizeUnit) {
      return { valid: false, error: 'Please select a Package Size Unit.' };
    }
    if (!areUnitsDimensionCompatible(config.baseUnit, config.packageSizeUnit)) {
      return {
        valid: false,
        error: `Incompatible conversion: cannot convert between ${config.packageSizeUnit} and base unit ${config.baseUnit}.`,
      };
    }
  }

  if (config.allowedUnits && config.allowedUnits.length > 0) {
    for (const u of config.allowedUnits) {
      if (
        config.productType === 'Liquid' &&
        (u === 'KG' || (u === 'Bag' && config.packageSizeUnit !== 'KG'))
      ) {
        return {
          valid: false,
          error: `Unit "${u}" cannot be enabled for a Liquid product without explicit packaging configuration.`,
        };
      }
      if (
        config.productType === 'Solid' &&
        (u === 'Litre' || u === 'Bottle' || u === 'Can')
      ) {
        return {
          valid: false,
          error: `Unit "${u}" cannot be enabled for a Solid / weight-based product.`,
        };
      }
    }
  }

  return { valid: true };
};

/**
 * Computes the exact list of units allowed in the Farmer Purchase dropdown for a product.
 * Never returns KG/Bag for liquid products unless explicitly configured as packaging.
 * Never returns Litre/Bottle/Can for solid/weight-based products.
 */
export const getAllowedUnitsForProduct = (config: ProductUnitConfig): FarmerPurchaseUnit[] => {
  const configurable = new Set(
    getConfigurableUnitsForProduct(config.productType, config.baseUnit, config.packageSizeUnit)
  );

  const filterCompatible = (units: FarmerPurchaseUnit[]): FarmerPurchaseUnit[] => {
    const out: FarmerPurchaseUnit[] = [];
    for (const u of units) {
      if (
        config.productType === 'Liquid' &&
        (u === 'KG' || (u === 'Bag' && config.packageSizeUnit !== 'KG'))
      ) {
        continue;
      }
      if (
        config.productType === 'Solid' &&
        (u === 'Litre' || u === 'Bottle' || u === 'Can')
      ) {
        continue;
      }
      if (!areUnitsDimensionCompatible(u, config.baseUnit) && u !== config.purchaseUnit) {
        continue;
      }
      if (!out.includes(u)) out.push(u);
    }
    return out;
  };

  if (config.allowedUnits && config.allowedUnits.length > 0) {
    const combined = config.allowedUnits.includes(config.purchaseUnit)
      ? config.allowedUnits
      : [config.purchaseUnit, ...config.allowedUnits];
    const filtered = filterCompatible(combined);
    if (filtered.length > 0) return filtered;
  }

  const defaults: FarmerPurchaseUnit[] = [];
  if (configurable.has(config.purchaseUnit) || config.purchaseUnit) {
    defaults.push(config.purchaseUnit);
  }

  // Only add base unit automatically for Solid products that have a configured package conversion
  if (
    config.productType === 'Solid' &&
    config.baseUnit === 'KG' &&
    config.packageSize &&
    config.packageSize > 0 &&
    config.packageSizeUnit === 'KG' &&
    !defaults.includes('KG')
  ) {
    defaults.push('KG');
  }

  const filtered = filterCompatible(defaults);
  return filtered.length > 0 ? filtered : [config.purchaseUnit];
};

/**
 * Validates that a chosen unit is permitted for the given product configuration.
 */
export const validatePurchaseUnitSelection = (
  config: ProductUnitConfig,
  selectedUnit: FarmerPurchaseUnit
): { valid: boolean; error?: string } => {
  if (
    config.productType === 'Liquid' &&
    selectedUnit === 'KG' &&
    !(config.allowedUnits?.includes('KG') && config.packageSizeUnit === 'KG')
  ) {
    return {
      valid: false,
      error: `KG is not allowed for liquid product "${config.name}".`,
    };
  }

  if (
    config.productType === 'Liquid' &&
    selectedUnit === 'Bag' &&
    !(config.allowedUnits?.includes('Bag') && config.packageSizeUnit === 'KG')
  ) {
    return {
      valid: false,
      error: `Bag is not allowed for liquid product "${config.name}" without packaging configuration.`,
    };
  }

  if (
    config.productType === 'Solid' &&
    (selectedUnit === 'Litre' || selectedUnit === 'Bottle' || selectedUnit === 'Can')
  ) {
    return {
      valid: false,
      error: `${selectedUnit} is not allowed for weight-based / solid product "${config.name}".`,
    };
  }

  const allowed = getAllowedUnitsForProduct(config);
  if (!allowed.includes(selectedUnit)) {
    return {
      valid: false,
      error: `Unit "${selectedUnit}" is not configured for "${config.name}". Allowed units: ${allowed.join(', ')}.`,
    };
  }

  return { valid: true };
};

/**
 * Computes base-unit stock increase and package-unit stock delta for a farmer purchase.
 * Never converts KG <-> Litre and never assumes package size when not configured.
 */
export const calculateBaseStockConversion = (
  config: ProductUnitConfig,
  quantity: number,
  selectedUnit: FarmerPurchaseUnit
): StockConversionResult => {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return {
      valid: false,
      error: 'Quantity must be greater than zero.',
      conversionApplied: false,
      packageQtyDelta: 0,
    };
  }

  const unitCheck = validatePurchaseUnitSelection(config, selectedUnit);
  if (!unitCheck.valid) {
    return {
      valid: false,
      error: unitCheck.error,
      conversionApplied: false,
      packageQtyDelta: 0,
    };
  }

  const stockUnitAsPurchase = config.stockUnit
    ? mapDairyUnitToPurchaseUnit(config.stockUnit)
    : config.purchaseUnit;

  const hasValidPackageConversion = Boolean(
    config.packageSize &&
      config.packageSize > 0 &&
      config.packageSizeUnit &&
      config.packageSizeUnit === config.baseUnit &&
      areUnitsDimensionCompatible(config.baseUnit, config.packageSizeUnit)
  );

  // Case 1: Purchased directly in the product's base unit (e.g., KG when baseUnit is KG, Litre when baseUnit is Litre)
  if (isDirectBaseMatch(selectedUnit, config.baseUnit)) {
    let packageQtyDelta = quantity;
    if (stockUnitAsPurchase !== config.baseUnit) {
      if (hasValidPackageConversion && config.packageSize && stockUnitAsPurchase === config.purchaseUnit) {
        packageQtyDelta = roundQty(quantity / config.packageSize);
      } else {
        // Cannot convert base unit to unconfigured package stock unit
        packageQtyDelta = quantity;
      }
    }
    return {
      valid: true,
      convertedBaseQty: roundQty(quantity),
      convertedBaseUnit: config.baseUnit,
      conversionApplied: false,
      packageQtyDelta: roundQty(packageQtyDelta),
    };
  }

  // Case 2: Purchased in configured package/purchase unit (e.g., Bag -> KG, Bottle -> Litre)
  if (hasValidPackageConversion && config.packageSize && selectedUnit === config.purchaseUnit) {
    const baseQty = roundQty(quantity * config.packageSize);
    const packageQtyDelta =
      stockUnitAsPurchase === config.baseUnit ? baseQty : roundQty(quantity);
    return {
      valid: true,
      convertedBaseQty: baseQty,
      convertedBaseUnit: config.baseUnit,
      conversionApplied: true,
      packageQtyDelta,
    };
  }

  // Case 3: No package conversion configured -> do NOT assume a weight/volume; record in selected unit
  if (!areUnitsDimensionCompatible(selectedUnit, config.baseUnit)) {
    return {
      valid: false,
      error: `Incompatible conversion between ${selectedUnit} and ${config.baseUnit}.`,
      conversionApplied: false,
      packageQtyDelta: 0,
    };
  }

  return {
    valid: true,
    convertedBaseQty: undefined,
    convertedBaseUnit: undefined,
    conversionApplied: false,
    packageQtyDelta: roundQty(quantity),
  };
};

/**
 * Returns default unit price for the selected unit based on the product's configured purchase price
 * and optional package conversion.
 */
export const getDefaultPriceForUnit = (
  config: ProductUnitConfig,
  selectedUnit: FarmerPurchaseUnit
): number => {
  const basePrice = roundCurrency(config.unitPrice || 0);
  if (basePrice <= 0) return 0;

  if (selectedUnit === config.purchaseUnit) {
    return basePrice;
  }

  const hasValidPackageConversion = Boolean(
    config.packageSize &&
      config.packageSize > 0 &&
      config.packageSizeUnit &&
      config.packageSizeUnit === config.baseUnit &&
      areUnitsDimensionCompatible(config.baseUnit, config.packageSizeUnit)
  );

  if (
    hasValidPackageConversion &&
    config.packageSize &&
    selectedUnit === config.baseUnit &&
    config.purchaseUnit !== config.baseUnit
  ) {
    return roundCurrency(basePrice / config.packageSize);
  }

  if (
    hasValidPackageConversion &&
    config.packageSize &&
    config.purchaseUnit === config.baseUnit &&
    selectedUnit !== config.baseUnit
  ) {
    return roundCurrency(basePrice * config.packageSize);
  }

  return basePrice;
};

/**
 * Parses numeric package size from legacy packSize strings like "50 kg Bag" or "1 L Pouch".
 */
const parseLegacyPackSize = (
  packSize: string
): { size?: number; unit?: BaseMeasurementUnit } => {
  const match = packSize.match(/(\d+(?:\.\d+)?)\s*(kg|g|l|litre|ml)\b/i);
  if (!match) return {};
  const num = parseFloat(match[1]);
  const rawUnit = match[2].toLowerCase();
  if (!Number.isFinite(num) || num <= 0) return {};
  if (rawUnit === 'kg') return { size: num, unit: 'KG' };
  if (rawUnit === 'g') return { size: roundQty(num / 1000), unit: 'KG' };
  if (rawUnit === 'l' || rawUnit === 'litre') return { size: num, unit: 'Litre' };
  if (rawUnit === 'ml') return { size: roundQty(num / 1000), unit: 'Litre' };
  return {};
};

/**
 * Normalizes any DairyProduct (new or legacy localStorage item) into a complete ProductUnitConfig.
 */
export const getProductEffectiveConfig = (product: DairyProduct): ProductUnitConfig => {
  const mappedUnit = mapDairyUnitToPurchaseUnit(product.unit);
  const nameLower = product.name.toLowerCase();
  const parsedPack = parseLegacyPackSize(product.packSize || '');

  const inferredType: ProductMeasurementType =
    product.productType ??
    (mappedUnit === 'Litre' ||
    mappedUnit === 'Bottle' ||
    mappedUnit === 'Can' ||
    nameLower.includes('liquid') ||
    product.category === 'Milk' ||
    product.category === 'Buttermilk'
      ? 'Liquid'
      : mappedUnit === 'Packet' || product.category === 'Supplements'
        ? 'Packaged'
        : product.category === 'Cattle Feed' ||
            product.category === 'Animal Fodder' ||
            mappedUnit === 'Bag' ||
            mappedUnit === 'KG'
          ? 'Solid'
          : 'Other');

  const inferredBaseUnit: BaseMeasurementUnit =
    product.baseUnit ??
    (inferredType === 'Liquid'
      ? 'Litre'
      : inferredType === 'Solid'
        ? 'KG'
        : parsedPack.unit ?? (mappedUnit === 'KG' ? 'KG' : mappedUnit === 'Litre' ? 'Litre' : 'Unit'));

  const purchaseUnit: FarmerPurchaseUnit = product.purchaseUnit ?? mappedUnit;

  const packageSize =
    product.packageSize !== undefined
      ? product.packageSize
      : purchaseUnit !== inferredBaseUnit && parsedPack.unit === inferredBaseUnit
        ? parsedPack.size
        : undefined;

  const packageSizeUnit =
    product.packageSizeUnit ??
    (packageSize ? inferredBaseUnit : undefined);

  const defaultPrice =
    product.purchasePrice > 0 ? product.purchasePrice : product.sellingPrice;

  return {
    name: product.name,
    productType: inferredType,
    baseUnit: inferredBaseUnit,
    purchaseUnit,
    allowedUnits: product.allowedPurchaseUnits,
    packageSize,
    packageSizeUnit,
    unitPrice: defaultPrice,
    stockUnit: product.unit,
  };
};

export const getProductBaseStock = (product: DairyProduct): number => {
  if (typeof product.baseStockQty === 'number' && Number.isFinite(product.baseStockQty)) {
    return roundQty(product.baseStockQty);
  }
  const cfg = getProductEffectiveConfig(product);
  const stockAsPurchase = mapDairyUnitToPurchaseUnit(product.unit);
  if (
    stockAsPurchase !== cfg.baseUnit &&
    cfg.packageSize &&
    cfg.packageSize > 0 &&
    cfg.packageSizeUnit === cfg.baseUnit
  ) {
    return roundQty(product.stockQty * cfg.packageSize);
  }
  return roundQty(product.stockQty);
};

export const inferFarmerCategoryFromProduct = (
  product: DairyProduct
): FarmerPurchaseCategory => {
  if (product.farmerCategory) return product.farmerCategory;
  const n = product.name.toLowerCase();
  if (n.includes('khal') || n.includes('khali')) return 'Khal';
  if (
    product.category === 'Animal Fodder' ||
    n.includes('fodder') ||
    n.includes('silage') ||
    n.includes('bhusa')
  ) {
    return 'Animal Fodder';
  }
  if (
    product.category === 'Supplements' ||
    n.includes('mineral') ||
    n.includes('calcium') ||
    n.includes('supplement')
  ) {
    return 'Cattle Supplements';
  }
  if (
    product.category === 'Cattle Feed' ||
    n.includes('dana') ||
    n.includes('feed') ||
    n.includes('pellets')
  ) {
    return 'Cattle Feed / Dana';
  }
  return 'Other Animal Feed Products';
};
