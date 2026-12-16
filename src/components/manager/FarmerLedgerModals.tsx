import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Package,
  Printer,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { useDairy } from '../../context/DairyContext';
import { Badge, Modal, formatINR } from '../ui/Common';
import type {
  BaseMeasurementUnit,
  DairyProduct,
  Farmer,
  FarmerDeductionCategory,
  FarmerLedgerEntryWithBalance,
  FarmerPaymentMethod,
  FarmerPaymentRecord,
  FarmerPurchase,
  FarmerPurchaseCategory,
  FarmerPurchasePaymentType,
  FarmerPurchaseUnit,
  ProductMeasurementType,
} from '../../types/erp';
import { TODAY } from '../../data/mockData';
import {
  FARMER_PURCHASE_CATEGORIES,
  computeFarmerSignedBalance,
  inferCategoryFromProduct,
  isFeedOrFarmerProduct,
  roundCurrency,
} from '../../utils/farmerLedger';
import {
  BASE_MEASUREMENT_UNITS,
  PRODUCT_MEASUREMENT_TYPES,
  calcLineTotal,
  calculateBaseStockConversion,
  getAllowedUnitsForProduct,
  getConfigurableUnitsForProduct,
  getDefaultPriceForUnit,
  getProductBaseStock,
  getProductEffectiveConfig,
  roundQty,
  validateProductUnitConfig,
  validatePurchaseUnitSelection,
  type ProductUnitConfig,
} from '../../utils/purchaseUnits';

// 1. Add Farmer Purchase Modal
const AddFarmerPurchaseForm: React.FC<{
  onClose: () => void;
  farmers: Farmer[];
  initialFarmerId: string;
}> = ({ onClose, farmers, initialFarmerId }) => {
  const {
    products,
    customFarmerProducts,
    centralSettings,
    getEffectivePriceForProduct,
    farmerLedgerEntries,
    farmerPurchases,
    recordFarmerPurchase,
  } = useDairy();

  const [farmerId, setFarmerId] = useState(initialFarmerId || farmers[0]?.id || '');

  const selectedFarmer = useMemo(
    () => farmers.find((f) => f.id === farmerId),
    [farmers, farmerId]
  );

  const inventoryFeedProducts = useMemo(() => {
    const branchId = selectedFarmer?.branchId;
    const feedItems = products.filter((p) => p.status !== 'Inactive' && isFeedOrFarmerProduct(p));
    const branchFirst = feedItems.filter((p) => !branchId || p.branchId === branchId);
    const others = feedItems.filter((p) => branchId && p.branchId !== branchId);
    return [...branchFirst, ...others];
  }, [products, selectedFarmer]);

  const firstProduct = inventoryFeedProducts[0];
  const firstConfig = firstProduct ? getProductEffectiveConfig(firstProduct) : undefined;
  const firstAllowedUnits = firstConfig ? getAllowedUnitsForProduct(firstConfig) : (['Bag'] as FarmerPurchaseUnit[]);

  const [category, setCategory] = useState<FarmerPurchaseCategory>(() =>
    firstProduct ? inferCategoryFromProduct(firstProduct) : 'Cattle Feed / Dana'
  );
  const [useInventoryItem, setUseInventoryItem] = useState<boolean>(Boolean(firstProduct));
  const [selectedProductId, setSelectedProductId] = useState<string>(firstProduct?.id || '');
  const [selectedCustomId, setSelectedCustomId] = useState<string>('');
  const [productName, setProductName] = useState<string>(firstProduct?.name || '');

  // Custom product configuration state
  const [customType, setCustomType] = useState<ProductMeasurementType>('Solid');
  const [customBaseUnit, setCustomBaseUnit] = useState<BaseMeasurementUnit>('KG');
  const [customPurchaseUnit, setCustomPurchaseUnit] = useState<FarmerPurchaseUnit>('Bag');
  const [customAllowedUnits, setCustomAllowedUnits] = useState<FarmerPurchaseUnit[]>(['Bag', 'KG']);
  const [customPackageSize, setCustomPackageSize] = useState<string>('');
  const [customPackageSizeUnit, setCustomPackageSizeUnit] = useState<BaseMeasurementUnit>('KG');

  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<FarmerPurchaseUnit>(() => firstAllowedUnits[0] || 'Bag');
  const [purchaseDate, setPurchaseDate] = useState(TODAY);
  const [unitPrice, setUnitPrice] = useState<string>(() => {
    if (!firstProduct || !firstConfig) return '';
    const defaultUnit = firstAllowedUnits[0] || 'Bag';
    const base = firstConfig.unitPrice > 0
      ? getDefaultPriceForUnit(firstConfig, defaultUnit)
      : getEffectivePriceForProduct(firstProduct.id, TODAY);
    return String(base);
  });
  const [isPriceManuallyEdited, setIsPriceManuallyEdited] = useState(false);
  const [paymentType, setPaymentType] = useState<FarmerPurchasePaymentType>(
    centralSettings.khata.defaultPurchasePaymentType
  );
  const [remarks, setRemarks] = useState('');
  const [validationError, setValidationError] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const submissionTokenRef = useRef<string>('');
  const refreshSubmissionToken = () => {
    submissionTokenRef.current = '';
  };

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId),
    [products, selectedProductId]
  );

  // Products matching selected category (for category-aware filtering)
  const categoryFilteredProducts = useMemo(() => {
    if (!useInventoryItem || category === 'Custom Products') return inventoryFeedProducts;
    return inventoryFeedProducts.filter((p) => inferCategoryFromProduct(p) === category);
  }, [inventoryFeedProducts, useInventoryItem, category]);

  const activeConfig: ProductUnitConfig = useMemo(() => {
    if (useInventoryItem && selectedProduct) {
      return getProductEffectiveConfig(selectedProduct);
    }
    const parsedPkg = customPackageSize.trim() ? parseFloat(customPackageSize) : undefined;
    return {
      name: productName || 'Custom Product',
      productType: customType,
      baseUnit: customBaseUnit,
      purchaseUnit: customPurchaseUnit,
      allowedUnits: customAllowedUnits,
      packageSize: parsedPkg && parsedPkg > 0 ? parsedPkg : undefined,
      packageSizeUnit: parsedPkg && parsedPkg > 0 ? customPackageSizeUnit : undefined,
      unitPrice: parseFloat(unitPrice) || 0,
    };
  }, [
    useInventoryItem,
    selectedProduct,
    productName,
    customType,
    customBaseUnit,
    customPurchaseUnit,
    customAllowedUnits,
    customPackageSize,
    customPackageSizeUnit,
    unitPrice,
  ]);

  const allowedUnits = useMemo(
    () => getAllowedUnitsForProduct(activeConfig),
    [activeConfig]
  );

  const applyInventoryProduct = (prod: DairyProduct | undefined, syncCategory = true) => {
    if (!prod) {
      setSelectedProductId('');
      setProductName('');
      return;
    }
    const cfg = getProductEffectiveConfig(prod);
    const units = getAllowedUnitsForProduct(cfg);
    const defaultUnit = units[0] || cfg.purchaseUnit;
    const defaultPrice = getDefaultPriceForUnit(cfg, defaultUnit);

    setSelectedProductId(prod.id);
    setProductName(prod.name);
    setUnit(defaultUnit);
    setUnitPrice(String(defaultPrice));
    setIsPriceManuallyEdited(false);
    setValidationError('');
    refreshSubmissionToken();
    if (syncCategory) {
      setCategory(inferCategoryFromProduct(prod));
    }
  };

  const applySavedCustomProduct = (customId: string) => {
    setSelectedCustomId(customId);
    setValidationError('');
    refreshSubmissionToken();
    if (!customId) {
      setProductName('');
      setUnitPrice('');
      setIsPriceManuallyEdited(false);
      return;
    }
    const found = customFarmerProducts.find((c) => c.id === customId);
    if (!found) return;
    setCategory(found.category);
    setProductName(found.name);
    setCustomType(found.productType);
    setCustomBaseUnit(found.baseUnit);
    setCustomPurchaseUnit(found.purchaseUnit);
    setCustomAllowedUnits(found.allowedUnits);
    setCustomPackageSize(found.packageSize ? String(found.packageSize) : '');
    setCustomPackageSizeUnit(found.packageSizeUnit || found.baseUnit);
    const cfg: ProductUnitConfig = {
      name: found.name,
      productType: found.productType,
      baseUnit: found.baseUnit,
      purchaseUnit: found.purchaseUnit,
      allowedUnits: found.allowedUnits,
      packageSize: found.packageSize,
      packageSizeUnit: found.packageSizeUnit,
      unitPrice: found.unitPrice,
    };
    const units = getAllowedUnitsForProduct(cfg);
    const defUnit = units[0] || found.purchaseUnit;
    setUnit(defUnit);
    setUnitPrice(String(getDefaultPriceForUnit(cfg, defUnit)));
    setIsPriceManuallyEdited(false);
  };

  const handleCategoryChange = (nextCategory: FarmerPurchaseCategory) => {
    setCategory(nextCategory);
    setValidationError('');
    refreshSubmissionToken();

    if (nextCategory === 'Custom Products') {
      setUseInventoryItem(false);
      setSelectedProductId('');
      if (!selectedCustomId) {
        setProductName('');
        setUnitPrice('');
      }
      return;
    }

    if (useInventoryItem) {
      const matching = inventoryFeedProducts.filter(
        (p) => inferCategoryFromProduct(p) === nextCategory
      );
      if (matching.length > 0) {
        const alreadyMatches =
          selectedProduct && inferCategoryFromProduct(selectedProduct) === nextCategory;
        if (!alreadyMatches) {
          applyInventoryProduct(matching[0], false);
        }
      } else {
        setSelectedProductId('');
        setProductName('');
        setUnitPrice('');
      }
    }
  };

  const handleUnitChange = (nextUnit: FarmerPurchaseUnit) => {
    setUnit(nextUnit);
    setValidationError('');
    refreshSubmissionToken();
    if (useInventoryItem && selectedProduct) {
      const cfg = getProductEffectiveConfig(selectedProduct);
      const nextDefaultPrice = getDefaultPriceForUnit(cfg, nextUnit);
      setUnitPrice(String(nextDefaultPrice));
      setIsPriceManuallyEdited(false);
    } else if (!useInventoryItem && selectedCustomId) {
      const found = customFarmerProducts.find((c) => c.id === selectedCustomId);
      if (found) {
        const cfg: ProductUnitConfig = {
          name: found.name,
          productType: found.productType,
          baseUnit: found.baseUnit,
          purchaseUnit: found.purchaseUnit,
          allowedUnits: found.allowedUnits,
          packageSize: found.packageSize,
          packageSizeUnit: found.packageSizeUnit,
          unitPrice: found.unitPrice,
        };
        setUnitPrice(String(getDefaultPriceForUnit(cfg, nextUnit)));
        setIsPriceManuallyEdited(false);
      }
    }
  };

  const handleCustomTypeChange = (nextType: ProductMeasurementType) => {
    const nextBase: BaseMeasurementUnit =
      nextType === 'Liquid' ? 'Litre' : nextType === 'Solid' ? 'KG' : 'Unit';
    const nextPurchaseUnit: FarmerPurchaseUnit =
      nextType === 'Liquid'
        ? 'Bottle'
        : nextType === 'Solid'
          ? 'Bag'
          : nextType === 'Packaged'
            ? 'Packet'
            : 'Unit';
    const nextAllowed: FarmerPurchaseUnit[] =
      nextType === 'Solid' ? [nextPurchaseUnit, 'KG'] : [nextPurchaseUnit];
    setCustomType(nextType);
    setCustomBaseUnit(nextBase);
    setCustomPurchaseUnit(nextPurchaseUnit);
    setCustomPackageSizeUnit(nextBase);
    setCustomAllowedUnits(Array.from(new Set(nextAllowed)));
    setUnit(nextPurchaseUnit);
    setValidationError('');
    refreshSubmissionToken();
  };

  const toggleCustomAllowedUnit = (u: FarmerPurchaseUnit) => {
    if (u === customPurchaseUnit) return;
    setCustomAllowedUnits((prev) =>
      prev.includes(u) ? prev.filter((x) => x !== u) : [...prev, u]
    );
    refreshSubmissionToken();
  };

  const rawQty = parseFloat(quantity);
  const rawPrice = parseFloat(unitPrice);
  const qtyNum = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 0;
  const priceNum = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
  const totalAmount = calcLineTotal(qtyNum, priceNum);

  const stockConversion = useMemo(
    () =>
      qtyNum > 0
        ? calculateBaseStockConversion(activeConfig, qtyNum, unit)
        : undefined,
    [activeConfig, qtyNum, unit]
  );

  const currentBaseStock = selectedProduct ? getProductBaseStock(selectedProduct) : 0;
  const projectedBaseStock =
    selectedProduct && stockConversion?.valid
      ? roundQty(currentBaseStock + (stockConversion.convertedBaseQty ?? stockConversion.packageQtyDelta))
      : currentBaseStock;
  const projectedPackageStock =
    selectedProduct && stockConversion?.valid
      ? roundQty(selectedProduct.stockQty + stockConversion.packageQtyDelta)
      : selectedProduct?.stockQty ?? 0;

  const farmerBal = useMemo(
    () =>
      selectedFarmer
        ? computeFarmerSignedBalance(selectedFarmer.id, farmerLedgerEntries, farmerPurchases)
        : { netPayable: 0, advanceReceivable: 0, rawBalance: 0 },
    [selectedFarmer, farmerLedgerEntries, farmerPurchases]
  );

  const projectedBalance =
    paymentType === 'Deduct From Farmer Milk Balance'
      ? roundCurrency(farmerBal.rawBalance - totalAmount)
      : farmerBal.rawBalance;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!selectedFarmer) {
      setValidationError('Please select a farmer before saving.');
      return;
    }

    if (useInventoryItem && !selectedProduct) {
      setValidationError('Please select an inventory product (or switch to Custom Product).');
      return;
    }

    if (!productName.trim()) {
      setValidationError('Please enter a product name.');
      return;
    }

    if (!Number.isFinite(rawQty) || rawQty <= 0) {
      setValidationError('Quantity must be greater than zero.');
      return;
    }

    if (!Number.isFinite(rawPrice)) {
      setValidationError('Please enter a valid unit price.');
      return;
    }
    if (rawPrice < 0) {
      setValidationError('Unit price cannot be negative.');
      return;
    }
    if (rawPrice <= 0 || totalAmount <= 0) {
      setValidationError('Unit price and total amount must be greater than zero.');
      return;
    }

    const unitCheck = validatePurchaseUnitSelection(activeConfig, unit);
    if (!unitCheck.valid) {
      setValidationError(unitCheck.error || 'Selected unit is incompatible with this product.');
      return;
    }

    if (!useInventoryItem) {
      const parsedPkg = customPackageSize.trim() ? parseFloat(customPackageSize) : undefined;
      const cfgCheck = validateProductUnitConfig({
        name: productName,
        productType: customType,
        baseUnit: customBaseUnit,
        purchaseUnit: customPurchaseUnit,
        allowedUnits: customAllowedUnits,
        packageSize: parsedPkg,
        packageSizeUnit: parsedPkg ? customPackageSizeUnit : undefined,
        purchasePrice: rawPrice,
      });
      if (!cfgCheck.valid) {
        setValidationError(cfgCheck.error || 'Invalid custom product unit configuration.');
        return;
      }
    }

    const convCheck = calculateBaseStockConversion(activeConfig, rawQty, unit);
    if (!convCheck.valid) {
      setValidationError(convCheck.error || 'Incompatible unit conversion.');
      return;
    }

    setValidationError('');
    setSubmitting(true);

    if (!submissionTokenRef.current) {
      submissionTokenRef.current = `fp-tok-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    }
    const parsedPkg = customPackageSize.trim() ? parseFloat(customPackageSize) : undefined;
    const res = recordFarmerPurchase({
      farmerId: selectedFarmer.id,
      category,
      productId: useInventoryItem && selectedProduct ? selectedProduct.id : undefined,
      productName: productName.trim(),
      isCustomProduct: !useInventoryItem || category === 'Custom Products',
      quantity: rawQty,
      unit,
      unitPrice: rawPrice,
      purchaseDate,
      paymentType,
      remarks,
      idempotencyKey: submissionTokenRef.current,
      customProductConfig: !useInventoryItem
        ? {
            name: productName.trim(),
            category,
            productType: customType,
            baseUnit: customBaseUnit,
            purchaseUnit: customPurchaseUnit,
            allowedUnits: Array.from(new Set([customPurchaseUnit, ...customAllowedUnits])),
            packageSize: parsedPkg && parsedPkg > 0 ? parsedPkg : undefined,
            packageSizeUnit: parsedPkg && parsedPkg > 0 ? customPackageSizeUnit : undefined,
            unitPrice: rawPrice,
          }
        : undefined,
    });

    setSubmitting(false);
    if (res.ok) {
      onClose();
    } else if (res.error) {
      setValidationError(res.error);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {/* 1 & 2: Select Farmer + Farmer Payable Balance */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Select Farmer (Name & ID) *
          </label>
          <select
            value={farmerId}
            onChange={(e) => {
              setFarmerId(e.target.value);
              setValidationError('');
              refreshSubmissionToken();
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">-- Select Farmer --</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.code} — {f.name} ({f.village})
              </option>
            ))}
          </select>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800/70">
          <p className="text-slate-500 dark:text-slate-400">Farmer Payable Balance</p>
          <p className="mt-0.5 text-base font-extrabold text-amber-700 dark:text-amber-400">
            {selectedFarmer
              ? farmerBal.rawBalance >= 0
                ? `${formatINR(farmerBal.netPayable)} Payable`
                : `${formatINR(farmerBal.advanceReceivable)} Advance`
              : 'Select a farmer'}
          </p>
        </div>
      </div>

      {/* 3, 4, 5, 6: Product Category, Inventory/Custom Product, SKU & Available Stock */}
      <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
            <Package className="h-4 w-4 text-green-700 dark:text-emerald-400" />
            Product Selection & Unit Configuration
          </span>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => {
                setUseInventoryItem(true);
                setValidationError('');
                if (category === 'Custom Products') {
                  const first = inventoryFeedProducts[0];
                  if (first) {
                    setCategory(inferCategoryFromProduct(first));
                    applyInventoryProduct(first);
                  } else {
                    setCategory('Cattle Feed / Dana');
                  }
                } else {
                  const match =
                    inventoryFeedProducts.find((p) => inferCategoryFromProduct(p) === category) ||
                    inventoryFeedProducts[0];
                  if (match) applyInventoryProduct(match);
                }
              }}
              className={`rounded-lg px-3 py-1 font-semibold ${
                useInventoryItem ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              From Inventory ({inventoryFeedProducts.length})
            </button>
            <button
              type="button"
              disabled={!centralSettings.inventory.allowCustomProductsInFarmerPurchase}
              onClick={() => {
                setUseInventoryItem(false);
                setSelectedProductId('');
                setSelectedCustomId('');
                setProductName('');
                setUnitPrice('');
                setIsPriceManuallyEdited(false);
                setValidationError('');
                refreshSubmissionToken();
                if (category !== 'Custom Products') {
                  setCategory('Custom Products');
                }
              }}
              className={`rounded-lg px-3 py-1 font-semibold disabled:opacity-40 ${
                !useInventoryItem ? 'bg-green-700 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Custom Product {customFarmerProducts.length > 0 ? `(${customFarmerProducts.length})` : ''}
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Product Category *
            </label>
            <select
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as FarmerPurchaseCategory)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-900"
            >
              {FARMER_PURCHASE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {useInventoryItem ? (
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Select Inventory Product *
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => {
                  const p = inventoryFeedProducts.find((x) => x.id === e.target.value);
                  applyInventoryProduct(p);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">-- Select Product --</option>
                {(categoryFilteredProducts.length > 0
                  ? categoryFilteredProducts
                  : inventoryFeedProducts
                ).map((p) => {
                  const cfg = getProductEffectiveConfig(p);
                  const displayPrice =
                    cfg.unitPrice > 0 ? cfg.unitPrice : getEffectivePriceForProduct(p.id, purchaseDate);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{displayPrice}/{cfg.purchaseUnit} (Stock: {p.stockQty} {p.unit})
                    </option>
                  );
                })}
              </select>
              {categoryFilteredProducts.length === 0 && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
                  No products specifically tagged under "{category}" — showing all feed products or switch to Custom Product.
                </p>
              )}
            </div>
          ) : (
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Saved Custom Product (or Create New)
              </label>
              <select
                value={selectedCustomId}
                onChange={(e) => applySavedCustomProduct(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">+ New Custom Product Configuration</option>
                {customFarmerProducts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.productType}) — ₹{c.unitPrice}/{c.purchaseUnit}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Custom Product Configuration Panel */}
        {!useInventoryItem && (
          <div className="grid gap-3 rounded-xl border border-emerald-200/80 bg-white p-3 sm:grid-cols-3 dark:border-emerald-900 dark:bg-slate-900">
            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Custom Product Name *
              </label>
              <input
                type="text"
                value={productName}
                onChange={(e) => {
                  setProductName(e.target.value);
                  setValidationError('');
                  refreshSubmissionToken();
                }}
                placeholder="e.g. Mustard Khal, Liquid Mineral Mix, Rope..."
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Product Type *
              </label>
              <select
                value={customType}
                onChange={(e) => handleCustomTypeChange(e.target.value as ProductMeasurementType)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
              >
                {PRODUCT_MEASUREMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Measurement Unit *
              </label>
              <select
                value={customBaseUnit}
                onChange={(e) => {
                  const nextBase = e.target.value as BaseMeasurementUnit;
                  setCustomBaseUnit(nextBase);
                  setCustomPackageSizeUnit(nextBase);
                  refreshSubmissionToken();
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
              >
                {BASE_MEASUREMENT_UNITS.filter((bu) => {
                  if (customType === 'Liquid' && bu === 'KG') return false;
                  if (customType === 'Solid' && bu === 'Litre') return false;
                  return true;
                }).map((bu) => (
                  <option key={bu} value={bu}>
                    {bu}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Purchase Unit *
              </label>
              <select
                value={customPurchaseUnit}
                onChange={(e) => {
                  const nextU = e.target.value as FarmerPurchaseUnit;
                  setCustomPurchaseUnit(nextU);
                  setCustomAllowedUnits((prev) =>
                    prev.includes(nextU) ? prev : [nextU, ...prev]
                  );
                  setUnit(nextU);
                  refreshSubmissionToken();
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
              >
                {getConfigurableUnitsForProduct(
                  customType,
                  customBaseUnit,
                  customPackageSizeUnit
                ).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Package Size (Optional)
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={customPackageSize}
                  onChange={(e) => {
                    setCustomPackageSize(e.target.value);
                    refreshSubmissionToken();
                  }}
                  placeholder="e.g. 50"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
                />
                <select
                  value={customPackageSizeUnit}
                  onChange={(e) =>
                    setCustomPackageSizeUnit(e.target.value as BaseMeasurementUnit)
                  }
                  className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {BASE_MEASUREMENT_UNITS.filter((bu) => {
                    if (customType === 'Liquid' && bu === 'KG') return false;
                    if (customType === 'Solid' && bu === 'Litre') return false;
                    return true;
                  }).map((bu) => (
                    <option key={bu} value={bu}>
                      {bu}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="sm:col-span-3">
              <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Allowed Units for this Custom Product (saved for future purchases)
              </label>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {getConfigurableUnitsForProduct(
                  customType,
                  customBaseUnit,
                  customPackageSizeUnit
                ).map((u) => {
                  const checked = customAllowedUnits.includes(u);
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => toggleCustomAllowedUnit(u)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                        checked
                          ? 'border-green-600 bg-green-700 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {u}
                      {u === customPurchaseUnit ? ' (Default)' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 5 & 6: Product SKU, Package Size & Available Stock Info Strip */}
        {useInventoryItem && selectedProduct && (
          <div className="grid gap-2 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-2.5 text-xs sm:grid-cols-3 dark:border-emerald-900 dark:bg-emerald-950/30">
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Product SKU & Type</span>
              <p className="font-semibold text-slate-900 dark:text-white">
                <span className="font-mono">{selectedProduct.sku}</span> • {activeConfig.productType}
                {activeConfig.packageSize
                  ? ` (${activeConfig.packageSize} ${activeConfig.packageSizeUnit}/${activeConfig.purchaseUnit})`
                  : ''}
              </p>
            </div>
            <div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Available Stock</span>
              <p className="font-bold text-emerald-700 dark:text-emerald-300">
                {selectedProduct.stockQty} {selectedProduct.unit}
                {activeConfig.packageSize && activeConfig.purchaseUnit !== activeConfig.baseUnit
                  ? ` (${currentBaseStock.toLocaleString('en-IN')} ${activeConfig.baseUnit})`
                  : ''}
              </p>
            </div>
            <div className="sm:text-right">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Stock After Purchase</span>
              <p className="font-bold text-green-800 dark:text-emerald-300">
                {stockConversion?.valid && qtyNum > 0 ? (
                  <>
                    {projectedPackageStock} {selectedProduct.unit}
                    {stockConversion.convertedBaseQty && stockConversion.convertedBaseUnit
                      ? ` (+${stockConversion.convertedBaseQty} ${stockConversion.convertedBaseUnit} → ${projectedBaseStock.toLocaleString('en-IN')} ${stockConversion.convertedBaseUnit})`
                      : ''}
                  </>
                ) : (
                  'Enter quantity'
                )}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 7, 8, 9, 11: Quantity, Smart Unit, Price Per Unit (₹), Purchase Date */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Quantity *
          </label>
          <input
            type="number"
            required
            min="0.01"
            step="any"
            value={quantity}
            onChange={(e) => {
              setQuantity(e.target.value);
              setValidationError('');
              refreshSubmissionToken();
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Unit * <span className="text-[10px] text-emerald-700 dark:text-emerald-400">({activeConfig.productType})</span>
          </label>
          <select
            value={unit}
            onChange={(e) => handleUnitChange(e.target.value as FarmerPurchaseUnit)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          >
            {allowedUnits.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="flex items-center justify-between gap-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Price Per Unit (₹) *
            </label>
            {isPriceManuallyEdited && useInventoryItem && selectedProduct && (
              <button
                type="button"
                onClick={() => {
                  const cfg = getProductEffectiveConfig(selectedProduct);
                  setUnitPrice(String(getDefaultPriceForUnit(cfg, unit)));
                  setIsPriceManuallyEdited(false);
                }}
                className="text-[10px] font-bold text-emerald-700 underline hover:text-emerald-800 dark:text-emerald-400"
              >
                Reset
              </button>
            )}
          </div>
          <input
            type="number"
            required
            min="0.01"
            step="0.01"
            value={unitPrice}
            onChange={(e) => {
              setUnitPrice(e.target.value);
              setIsPriceManuallyEdited(true);
              setValidationError('');
              refreshSubmissionToken();
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Purchase Date *
          </label>
          <input
            type="date"
            required
            value={purchaseDate}
            onChange={(e) => {
              setPurchaseDate(e.target.value);
              refreshSubmissionToken();
            }}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      {/* 10: Real-time Automatic Total Purchase Amount (₹) Summary */}
      <div className="grid gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50/60 p-3.5 sm:grid-cols-4 dark:border-emerald-900 dark:bg-emerald-950/30">
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Quantity & Unit</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
            {qtyNum > 0 ? `${qtyNum} ${unit}` : `0 ${unit}`}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Price Per {unit}</p>
          <p className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
            {formatINR(priceNum)}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Inventory Addition</p>
          <p className="mt-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
            {useInventoryItem && selectedProduct
              ? stockConversion?.valid && stockConversion.convertedBaseQty
                ? `+${stockConversion.convertedBaseQty} ${stockConversion.convertedBaseUnit}`
                : qtyNum > 0
                  ? `+${qtyNum} ${unit}`
                  : '—'
              : stockConversion?.valid && stockConversion.convertedBaseQty
                ? `${stockConversion.convertedBaseQty} ${stockConversion.convertedBaseUnit} (Custom)`
                : 'Custom Item'}
          </p>
        </div>
        <div className="sm:text-right">
          <label className="text-[11px] font-bold uppercase tracking-wide text-green-800 dark:text-emerald-300">
            Total Purchase Amount (₹)
          </label>
          <p className="mt-0.5 text-xl font-extrabold text-green-800 dark:text-emerald-300">
            {formatINR(totalAmount)}
          </p>
        </div>
      </div>

      {/* 12: Payment Type */}
      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Payment Type *
        </label>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
          {(
            [
              {
                type: 'Deduct From Farmer Milk Balance',
                desc: 'Deducts from milk payable / adds to advance',
                badge: 'Khata Deduct',
              },
              {
                type: 'Cash Payment',
                desc: 'Paid cash now — milk balance NOT deducted',
                badge: 'No Balance Impact',
              },
              {
                type: 'UPI Payment',
                desc: 'Paid via UPI — milk balance NOT deducted',
                badge: 'No Balance Impact',
              },
              {
                type: 'Credit / Pending',
                desc: 'Pending credit — settle later via cash or khata',
                badge: 'Credit Due',
              },
            ] as { type: FarmerPurchasePaymentType; desc: string; badge: string }[]
          ).map((opt) => {
            const active = paymentType === opt.type;
            return (
              <button
                key={opt.type}
                type="button"
                onClick={() => {
                  setPaymentType(opt.type);
                  refreshSubmissionToken();
                }}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-green-600 bg-green-50/90 dark:border-emerald-500 dark:bg-emerald-950/40'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    {opt.type}
                  </span>
                  <Badge variant={active ? 'green' : 'slate'}>{opt.badge}</Badge>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Remarks</label>
        <input
          type="text"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional note (e.g. morning bag delivery, slip ref...)"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60">
        <div>
          <p className="text-slate-500 dark:text-slate-400">Formula Breakdown</p>
          <p className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
            {qtyNum} {unit} × {formatINR(priceNum)} = {formatINR(totalAmount)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-slate-500 dark:text-slate-400">Balance After Purchase</p>
          <p
            className={`mt-0.5 text-sm font-extrabold ${
              projectedBalance < 0
                ? 'text-rose-600 dark:text-rose-400'
                : projectedBalance > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {projectedBalance < 0
              ? `${formatINR(Math.abs(projectedBalance))} Advance`
              : `${formatINR(projectedBalance)} Payable`}
          </p>
        </div>
      </div>

      {validationError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
        >
          <ShoppingBag className="h-4 w-4" />
          {submitting ? 'Saving...' : 'Save Purchase'}
        </button>
      </div>
    </form>
  );
};

export const AddFarmerPurchaseModal: React.FC<{
  open: boolean;
  onClose: () => void;
  farmers: Farmer[];
  initialFarmerId: string;
}> = ({ open, onClose, farmers, initialFarmerId }) => (
  <Modal
    open={open}
    onClose={onClose}
    title="Add Farmer Purchase (Feed / Dana / Khal / Products)"
    subtitle="Record cattle feed or product purchases with automatic inventory & khata sync"
    maxWidth="max-w-2xl"
  >
    {open && (
      <AddFarmerPurchaseForm
        key={initialFarmerId}
        onClose={onClose}
        farmers={farmers}
        initialFarmerId={initialFarmerId}
      />
    )}
  </Modal>
);

// 2. Pay Farmer Modal
const PayFarmerForm: React.FC<{
  onClose: () => void;
  farmer: Farmer;
  onPaymentSuccess: (payment: FarmerPaymentRecord) => void;
}> = ({ onClose, farmer, onPaymentSuccess }) => {
  const { farmerLedgerEntries, farmerPurchases, recordFarmerPayment } = useDairy();

  const balanceInfo = useMemo(
    () => computeFarmerSignedBalance(farmer.id, farmerLedgerEntries, farmerPurchases),
    [farmer.id, farmerLedgerEntries, farmerPurchases]
  );

  const [amount, setAmount] = useState(() =>
    balanceInfo.netPayable > 0 ? String(balanceInfo.netPayable) : ''
  );
  const [paymentDate, setPaymentDate] = useState(TODAY);
  const [method, setMethod] = useState<FarmerPaymentMethod>('Bank Transfer');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const amtNum = Math.max(0, parseFloat(amount) || 0);
  const afterSigned = roundCurrency(balanceInfo.rawBalance - amtNum);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || amtNum <= 0) return;
    setSubmitting(true);
    const idempotencyKey = `fpay-${farmer.id}-${paymentDate}-${amtNum}-${Date.now()}`;
    const res = recordFarmerPayment({
      farmerId: farmer.id,
      amount: amtNum,
      paymentDate,
      method,
      reference,
      remarks,
      idempotencyKey,
    });
    setSubmitting(false);
    if (res.ok && res.data) {
      onClose();
      onPaymentSuccess(res.data.payment);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs dark:border-amber-900 dark:bg-amber-950/30">
        <div>
          <p className="text-amber-800 dark:text-amber-300">Current Net Payable</p>
          <p className="mt-0.5 text-lg font-extrabold text-amber-700 dark:text-amber-400">
            {formatINR(balanceInfo.netPayable)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-slate-500 dark:text-slate-400">Current Advance / Receivable</p>
          <p className="mt-0.5 text-base font-bold text-rose-600 dark:text-rose-400">
            {formatINR(balanceInfo.advanceReceivable)}
          </p>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Payment Amount (₹) *
          </label>
          <div className="flex flex-wrap gap-1.5">
            {balanceInfo.netPayable > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setAmount(String(balanceInfo.netPayable))}
                  className="rounded-lg bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-800 hover:bg-green-200 dark:bg-emerald-950 dark:text-emerald-300"
                >
                  Full ({formatINR(balanceInfo.netPayable)})
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(String(roundCurrency(balanceInfo.netPayable / 2)))}
                  className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                >
                  50%
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => setAmount('2000')}
              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            >
              ₹2,000
            </button>
          </div>
        </div>
        <input
          type="number"
          required
          min="1"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="mt-1 w-full rounded-xl border-2 border-green-600 bg-white px-3 py-2 text-lg font-extrabold outline-none dark:bg-slate-900"
        />
        {afterSigned < 0 && amtNum > 0 && (
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            Payment exceeds net payable — excess {formatINR(Math.abs(afterSigned))} will be recorded as Farmer Advance / Receivable.
          </p>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Payment Date *
          </label>
          <input
            type="date"
            required
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Payment Method *
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as FarmerPaymentMethod)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
          </select>
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Transaction Reference (UTR / UPI ID / Voucher Ref)
        </label>
        <input
          type="text"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="Auto-generated if left blank (e.g. UTR-981231)"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Remarks</label>
        <input
          type="text"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. 15-day milk cycle settlement"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-green-600 dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div className="flex items-center justify-between rounded-xl bg-slate-100/80 px-3.5 py-2.5 text-xs dark:bg-slate-800">
        <span className="text-slate-600 dark:text-slate-300">Remaining Balance After Payout:</span>
        <strong
          className={`text-sm ${
            afterSigned < 0
              ? 'text-rose-600 dark:text-rose-400'
              : afterSigned > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
          }`}
        >
          {afterSigned < 0
            ? `${formatINR(Math.abs(afterSigned))} Advance`
            : `${formatINR(afterSigned)} Payable`}
        </strong>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || amtNum <= 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800 disabled:opacity-50"
        >
          <Wallet className="h-4 w-4" />
          Record Payment & Generate Receipt
        </button>
      </div>
    </form>
  );
};

export const PayFarmerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  farmer: Farmer | undefined;
  onPaymentSuccess: (payment: FarmerPaymentRecord) => void;
}> = ({ open, onClose, farmer, onPaymentSuccess }) => (
  <Modal
    open={open && Boolean(farmer)}
    onClose={onClose}
    title={farmer ? `Pay Farmer — ${farmer.name}` : 'Pay Farmer'}
    subtitle={farmer ? `${farmer.code} • ${farmer.village} • Bank: ${farmer.bankAccount}` : undefined}
    maxWidth="max-w-lg"
  >
    {open && farmer && (
      <PayFarmerForm
        key={farmer.id}
        onClose={onClose}
        farmer={farmer}
        onPaymentSuccess={onPaymentSuccess}
      />
    )}
  </Modal>
);

// 3. Add Other Deduction / Refund / Adjustment Modal
const AddDeductionForm: React.FC<{
  onClose: () => void;
  farmer: Farmer;
}> = ({ onClose, farmer }) => {
  const { recordFarmerDeduction } = useDairy();

  const [entryKind, setEntryKind] = useState<'Other Deduction' | 'Refund' | 'Adjustment'>(
    'Other Deduction'
  );
  const [adjustmentDirection, setAdjustmentDirection] = useState<'Credit' | 'Debit'>('Debit');
  const [category, setCategory] = useState<FarmerDeductionCategory>('Veterinary');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(TODAY);
  const [remarks, setRemarks] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!title.trim() || Number.isNaN(amt) || amt <= 0) return;

    const res = recordFarmerDeduction({
      farmerId: farmer.id,
      entryKind,
      adjustmentDirection: entryKind === 'Adjustment' ? adjustmentDirection : undefined,
      category,
      title,
      amount: amt,
      date,
      remarks,
      idempotencyKey: `ded-${farmer.id}-${date}-${amt}-${Date.now()}`,
    });
    if (res.ok) onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {(['Other Deduction', 'Refund', 'Adjustment'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setEntryKind(k)}
            className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
              entryKind === k
                ? 'border-green-600 bg-green-50 text-green-800 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {k}
          </button>
        ))}
      </div>

      {entryKind === 'Adjustment' && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAdjustmentDirection('Credit')}
            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
              adjustmentDirection === 'Credit'
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            Credit (+ Payable to Farmer)
          </button>
          <button
            type="button"
            onClick={() => setAdjustmentDirection('Debit')}
            className={`rounded-xl border px-3 py-2 text-xs font-bold ${
              adjustmentDirection === 'Debit'
                ? 'border-rose-600 bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            Debit (- Deduct from Farmer)
          </button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FarmerDeductionCategory)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="Veterinary">Veterinary</option>
            <option value="Loan / EMI">Loan / EMI</option>
            <option value="Transport">Transport</option>
            <option value="Equipment / Can">Equipment / Can</option>
            <option value="Penalty">Penalty</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Date *</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Description / Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Milk Can Deposit, Vet Injection, Bonus Adjustment"
            className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Amount (₹) *
          </label>
          <input
            type="number"
            required
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Remarks</label>
        <input
          type="text"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional audit remarks"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-5 py-2 text-xs font-bold text-white hover:bg-green-800"
        >
          <CheckCircle2 className="h-4 w-4" />
          Save Ledger Entry
        </button>
      </div>
    </form>
  );
};

export const AddDeductionModal: React.FC<{
  open: boolean;
  onClose: () => void;
  farmer: Farmer | undefined;
}> = ({ open, onClose, farmer }) => (
  <Modal
    open={open && Boolean(farmer)}
    onClose={onClose}
    title={farmer ? `Deduction / Refund / Adjustment — ${farmer.name}` : 'Deduction'}
    subtitle={farmer ? `${farmer.code} • Posts directly to Farmer Financial Ledger` : undefined}
    maxWidth="max-w-lg"
  >
    {open && farmer && <AddDeductionForm key={farmer.id} onClose={onClose} farmer={farmer} />}
  </Modal>
);

// 4. Payment Receipt Modal (Printable & PDF)
export const PaymentReceiptModal: React.FC<{
  payment: FarmerPaymentRecord | null;
  onClose: () => void;
}> = ({ payment, onClose }) => {
  const { business, farmers } = useDairy();
  if (!payment) return null;
  const farmer = farmers.find((f) => f.id === payment.farmerId);

  const printReceiptWindow = () => {
    const win = window.open('', '_blank', 'width=720,height=780');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Farmer Payment Receipt - ${payment.receiptNo}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 28px; color: #0f172a; }
            .box { border: 2px solid #15803d; border-radius: 12px; padding: 22px; max-width: 580px; margin: 0 auto; }
            .head { display: flex; justify-content: space-between; border-bottom: 1px dashed #cbd5e1; padding-bottom: 12px; margin-bottom: 14px; }
            .title { font-size: 18px; font-weight: 800; color: #14532d; margin: 0; }
            .sub { font-size: 11px; color: #64748b; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; margin-bottom: 14px; }
            .amt { background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 12px; text-align: center; margin: 14px 0; }
            .amt strong { font-size: 22px; color: #15803d; }
            .foot { border-top: 1px dashed #cbd5e1; padding-top: 10px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          <div class="box">
            <div class="head">
              <div>
                <h1 class="title">${business.name}</h1>
                <div class="sub">${business.address} • ${business.phone}</div>
              </div>
              <div style="text-align:right">
                <div style="font-weight:800;font-size:13px;color:#15803d">PAYMENT RECEIPT</div>
                <div class="sub">${payment.receiptNo} • ${payment.voucherNo}</div>
              </div>
            </div>
            <div class="grid">
              <div><strong>Farmer:</strong> ${payment.farmerName} (${payment.farmerCode})</div>
              <div><strong>Date:</strong> ${payment.paymentDate}</div>
              <div><strong>Village / Mobile:</strong> ${farmer?.village || '-'} • ${farmer?.mobile || '-'}</div>
              <div><strong>Method:</strong> ${payment.method}</div>
              <div><strong>Reference:</strong> ${payment.reference}</div>
              <div><strong>Added By:</strong> ${payment.addedBy}</div>
            </div>
            <div class="amt">
              <div style="font-size:11px;color:#065f46">Amount Paid</div>
              <strong>${formatINR(payment.amount)}</strong>
            </div>
            <div class="grid">
              <div><strong>Previous Balance:</strong> ${formatINR(payment.previousBalance)}</div>
              <div><strong>Remaining Balance:</strong> ${
                payment.remainingBalance < 0
                  ? `${formatINR(Math.abs(payment.remainingBalance))} (Advance)`
                  : `${formatINR(payment.remainingBalance)} (Payable)`
              }</div>
            </div>
            <div style="font-size:12px;margin-bottom:14px"><strong>Remarks:</strong> ${payment.remarks}</div>
            <div class="foot">
              <span>Status: ${payment.status}</span>
              <span>Authorized Signatory (${business.name})</span>
            </div>
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  return (
    <Modal
      open={!!payment}
      onClose={onClose}
      title={`Farmer Payment Receipt • ${payment.receiptNo}`}
      subtitle={`Voucher ${payment.voucherNo} • ${payment.paymentDate}`}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4">
        <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-emerald-200/70 pb-3 dark:border-emerald-800">
            <div>
              <p className="text-sm font-extrabold text-green-900 dark:text-emerald-300">
                {business.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {business.address}
              </p>
            </div>
            <Badge variant={payment.status === 'Reversed' ? 'red' : 'green'}>
              {payment.status === 'Reversed' ? 'Reversed' : 'Paid Receipt'}
            </Badge>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <p className="text-slate-400">Farmer</p>
              <p className="font-bold text-slate-900 dark:text-white">
                {payment.farmerName} ({payment.farmerCode})
              </p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Payment Date</p>
              <p className="font-bold">{payment.paymentDate}</p>
            </div>
            <div>
              <p className="text-slate-400">Payment Method</p>
              <p className="font-semibold">{payment.method}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400">Transaction Reference</p>
              <p className="font-mono font-semibold">{payment.reference}</p>
            </div>
          </div>

          <div className="my-3 rounded-xl bg-white p-3 text-center shadow-xs dark:bg-slate-900">
            <p className="text-[11px] font-medium text-slate-500">Total Amount Paid</p>
            <p className="mt-0.5 inline-flex items-center gap-1 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
              <IndianRupee className="h-5 w-5" />
              {payment.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-white/80 p-2 dark:bg-slate-900/60">
              <span className="text-slate-400">Previous Balance</span>
              <p className="font-bold">{formatINR(payment.previousBalance)}</p>
            </div>
            <div className="rounded-lg bg-white/80 p-2 text-right dark:bg-slate-900/60">
              <span className="text-slate-400">Remaining Balance</span>
              <p className="font-bold text-amber-700 dark:text-amber-400">
                {payment.remainingBalance < 0
                  ? `${formatINR(Math.abs(payment.remainingBalance))} Advance`
                  : `${formatINR(payment.remainingBalance)} Payable`}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
            <strong>Remarks:</strong> {payment.remarks}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Recorded by: {payment.addedBy}</p>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            onClick={printReceiptWindow}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800"
          >
            <Printer className="h-4 w-4" />
            Print / Save Receipt PDF
          </button>
        </div>
      </div>
    </Modal>
  );
};

// 5. Ledger Transaction Detail & Authorized Reversal Modal
const LedgerDetailContent: React.FC<{
  entry: FarmerLedgerEntryWithBalance;
  onClose: () => void;
}> = ({ entry, onClose }) => {
  const {
    effectiveLedgerPermissions,
    farmerPurchases,
    farmerPayments,
    reverseFarmerLedgerEntry,
  } = useDairy();
  const [reverseReason, setReverseReason] = useState('');
  const [confirmReverse, setConfirmReverse] = useState(false);

  const linkedPurchase =
    entry.sourceType === 'Purchase'
      ? farmerPurchases.find((p) => p.id === entry.sourceId)
      : undefined;
  const linkedPayment =
    entry.sourceType === 'Payment'
      ? farmerPayments.find((p) => p.id === entry.sourceId)
      : undefined;

  const canReverse =
    effectiveLedgerPermissions.canReverseTransaction &&
    entry.status === 'Active' &&
    entry.sourceType !== 'Reversal' &&
    !entry.reversedByEntryId;

  const handleReverse = (e: React.FormEvent) => {
    e.preventDefault();
    const res = reverseFarmerLedgerEntry(entry.id, reverseReason);
    if (res.ok) {
      onClose();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
        <div className="flex items-center gap-2">
          <Badge variant={entry.creditAmount > 0 ? 'green' : 'red'}>
            {entry.transactionType}
          </Badge>
          <Badge variant={entry.status === 'Reversed' ? 'red' : 'slate'}>
            {entry.status}
          </Badge>
        </div>
        <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-300">
          Ref: {entry.referenceNo}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
          <p className="text-slate-400">Credit (+)</p>
          <p className="mt-0.5 text-base font-extrabold text-emerald-700 dark:text-emerald-400">
            {entry.creditAmount > 0 ? `+${formatINR(entry.creditAmount)}` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
          <p className="text-slate-400">Debit (-)</p>
          <p className="mt-0.5 text-base font-extrabold text-rose-600 dark:text-rose-400">
            {entry.debitAmount > 0 ? `-${formatINR(entry.debitAmount)}` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
          <p className="text-slate-400">Running Balance</p>
          <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
            {entry.runningBalance < 0
              ? `${formatINR(Math.abs(entry.runningBalance))} Advance`
              : `${formatINR(entry.runningBalance)} Payable`}
          </p>
        </div>
        <div className="rounded-xl border border-slate-100 p-3 dark:border-slate-800">
          <p className="text-slate-400">Payment / Ledger Mode</p>
          <p className="mt-0.5 font-semibold">{entry.paymentMethod}</p>
        </div>
      </div>

      <div className="space-y-1.5 rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800">
        <p>
          <strong>Description:</strong> {entry.description}
        </p>
        {entry.remarks && (
          <p>
            <strong>Remarks:</strong> {entry.remarks}
          </p>
        )}
        <p className="text-slate-500">
          <strong>Added By:</strong> {entry.addedBy} ({entry.addedByRole}) •{' '}
          <strong>Affects Milk Balance:</strong> {entry.affectsBalance ? 'Yes' : 'No'}
        </p>
        {linkedPurchase && (
          <p className="text-slate-500">
            <strong>Purchase Info:</strong> {linkedPurchase.category} • {linkedPurchase.quantity}{' '}
            {linkedPurchase.unit} @ {formatINR(linkedPurchase.unitPrice)} • Inventory:{' '}
            {linkedPurchase.stockAdded
              ? `+${linkedPurchase.baseQtyAdded ?? linkedPurchase.quantity} ${linkedPurchase.baseUnitAdded ?? linkedPurchase.unit} Added`
              : linkedPurchase.stockDeducted
                ? 'Legacy Linked'
                : 'Custom Item'}
          </p>
        )}
        {linkedPayment && (
          <p className="text-slate-500">
            <strong>Voucher:</strong> {linkedPayment.voucherNo} • Prev Bal:{' '}
            {formatINR(linkedPayment.previousBalance)} → Rem Bal:{' '}
            {formatINR(linkedPayment.remainingBalance)}
          </p>
        )}
      </div>

      {canReverse ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/30">
          {!confirmReverse ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs">
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  Audit-Safe Correction / Reversal
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-400">
                  Financial records are never permanently deleted. Reverse creates a counter-entry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmReverse(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reverse Entry
              </button>
            </div>
          ) : (
            <form onSubmit={handleReverse} className="space-y-2.5">
              <label className="block text-xs font-bold text-rose-700 dark:text-rose-300">
                Authorization Reason for Reversal *
              </label>
              <input
                type="text"
                required
                value={reverseReason}
                onChange={(e) => setReverseReason(e.target.value)}
                placeholder="e.g. Wrong quantity entered, farmer returned feed bag..."
                className="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500 dark:border-rose-800 dark:bg-slate-900"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReverse(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Confirm Authorized Reversal
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        entry.status === 'Reversed' && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
            This transaction has been reversed via a linked counter-entry in the audit trail.
          </div>
        )
      )}
    </div>
  );
};

export const LedgerDetailModal: React.FC<{
  entry: FarmerLedgerEntryWithBalance | null;
  onClose: () => void;
}> = ({ entry, onClose }) => (
  <Modal
    open={!!entry}
    onClose={onClose}
    title={entry ? `Transaction ${entry.transactionId}` : 'Transaction Details'}
    subtitle={entry ? `${entry.farmerName} (${entry.farmerCode}) • ${entry.dateTime}` : undefined}
    maxWidth="max-w-lg"
  >
    {entry && <LedgerDetailContent key={entry.id} entry={entry} onClose={onClose} />}
  </Modal>
);

// 6. Settle Credit / Pending Purchase Modal
const SettleCreditPurchaseForm: React.FC<{
  purchase: FarmerPurchase;
  onClose: () => void;
}> = ({ purchase, onClose }) => {
  const { settleCreditPurchase } = useDairy();
  const [method, setMethod] = useState<
    'Cash' | 'UPI' | 'Bank Transfer' | 'Deduct From Farmer Milk Balance'
  >('Deduct From Farmer Milk Balance');
  const [reference, setReference] = useState('');
  const [remarks, setRemarks] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = settleCreditPurchase(purchase.id, method, reference, remarks);
    if (res.ok) onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
        Pending Credit Amount: <strong className="text-sm">{formatINR(purchase.totalAmount)}</strong>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Settlement Mode *
        </label>
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as typeof method)}
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
        >
          <option value="Deduct From Farmer Milk Balance">Deduct From Farmer Milk Balance</option>
          <option value="Cash">Cash Payment (No Milk Balance Deduction)</option>
          <option value="UPI">UPI Payment (No Milk Balance Deduction)</option>
          <option value="Bank Transfer">Bank Transfer (No Milk Balance Deduction)</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Reference (Optional)
        </label>
        <input
          type="text"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          placeholder="e.g. UPI-99102 or Cash Receipt"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Remarks</label>
        <input
          type="text"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Optional settlement note"
          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800"
        >
          <CreditCard className="h-4 w-4" />
          Confirm Settlement
        </button>
      </div>
    </form>
  );
};

export const SettleCreditPurchaseModal: React.FC<{
  purchase: FarmerPurchase | null;
  onClose: () => void;
}> = ({ purchase, onClose }) => (
  <Modal
    open={!!purchase}
    onClose={onClose}
    title={purchase ? `Settle Credit Purchase • ${purchase.purchaseNo}` : 'Settle Credit Purchase'}
    subtitle={purchase ? `${purchase.farmerName} • ${purchase.productName}` : undefined}
    maxWidth="max-w-md"
  >
    {purchase && (
      <SettleCreditPurchaseForm key={purchase.id} purchase={purchase} onClose={onClose} />
    )}
  </Modal>
);
