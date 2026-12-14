"use client";

import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, X, Upload, Plus, Truck, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DocumentUploadWithCamera } from "@/components/ui/DocumentUploadWithCamera";
import { useVehicles, useUpdateVehicle } from "@/hooks/useQueries";
import { useQueryClient } from "@tanstack/react-query";
import { vehiclesApi } from "@/lib/api";
import { toast } from "sonner";
import type { Priority, Stage, Vehicle } from "@/types";

const MODELS_MAP: Record<string, string[]> = {
  "DV": ["DV-120", "DV-170", "DV- 220 City", "DV- 220 MAXX", "DV- 260 Strom", "DV-330", "Other"],
  "HD": ["HD-120", "HD-170", "HD- 220 City", "HD- 220 MAXX", "HD- 260 Strom", "HD-330", "Other"],
  "PV": ["PV-120", "PV-170", "PV- 220 City", "PV- 220 MAXX", "PV- 260 Strom", "PV-330", "Other"],
  "PIAGGIO": ["PIAGGIO", "Other"],
  "Montra Electric": ["Montra Electric", "Other"],
  "TATA MOTORS": ["TATA MOTORS", "Other"],
  "MAHINDRA": ["MAHINDRA", "Other"],
  "Other": ["Other"],
};

function CustomModelSelect({ value, onChange }: { value: string, onChange: (v: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedSeries, setExpandedSeries] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-muted/50 border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60 transition-all flex items-center justify-between text-left"
      >
        <span>{value || "Select Model Series"}</span>
        <ChevronDown size={14} className="text-muted-foreground" />
      </button>
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-popover border border-border rounded-lg shadow-lg max-h-60 overflow-y-auto py-1">
          {Object.entries(MODELS_MAP).map(([series, models]) => (
            <div key={series}>
              <button
                type="button"
                onClick={() => setExpandedSeries(expandedSeries === series ? null : series)}
                className="w-full text-left px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-muted/50 flex items-center justify-between"
              >
                <span>{series} Series</span>
                <ChevronDown size={12} className={cn("transition-transform", expandedSeries === series && "rotate-180")} />
              </button>
              {expandedSeries === series && (
                <div className="pl-4 bg-muted/20">
                  {models.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        onChange(m);
                        setIsOpen(false);
                      }}
                      className="w-full text-left px-3 py-1 text-xs text-foreground hover:bg-primary/10"
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChassisCombobox({
  value,
  onChange,
  vehiclesList,
  placeholder = "Enter or select Chassis / VIN",
  inputCls = "",
}: {
  value: string;
  onChange: (v: string) => void;
  vehiclesList: Vehicle[];
  placeholder?: string;
  inputCls?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  const query = (value || "").trim().toLowerCase();

  const filteredVehicles = React.useMemo(() => {
    if (!query) return vehiclesList.slice(0, 15);
    return vehiclesList.filter((v) => {
      const chassis = (v.chassisNumber || v.vin || "").toLowerCase();
      const tracking = (v.trackingId || "").toLowerCase();
      const oem = (v.oemName || "").toLowerCase();
      const dealer = (v.dealerName || "").toLowerCase();
      return (
        chassis.includes(query) ||
        tracking.includes(query) ||
        oem.includes(query) ||
        dealer.includes(query)
      );
    }).slice(0, 20);
  }, [vehiclesList, query]);

  return (
    <div ref={dropdownRef} className="relative w-full">
      <div className="relative">
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          className={cn(inputCls, "font-mono text-xs md:text-sm pr-7")}
          required
        />
        <ChevronDown 
          size={13} 
          className={cn(
            "absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none transition-transform duration-200",
            isOpen && "rotate-180"
          )} 
        />
      </div>

      {isOpen && (
        <div 
          className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-popover text-popover-foreground border border-border rounded-xl shadow-2xl max-h-60 overflow-y-auto p-1.5 space-y-1 w-full min-w-[260px]"
        >
          {filteredVehicles.length > 0 ? (
            filteredVehicles.map((v) => {
              const chassis = v.chassisNumber || v.vin || "";
              if (!chassis) return null;
              return (
                <div
                  key={v.id}
                  onClick={() => {
                    onChange(chassis);
                    setIsOpen(false);
                  }}
                  className="p-2 sm:p-2.5 hover:bg-muted/80 active:bg-primary/10 rounded-lg cursor-pointer transition-colors text-left"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono font-bold text-xs sm:text-sm text-foreground break-all">
                      {chassis}
                    </span>
                    <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground shrink-0">
                      {v.currentStage || "vehicle"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-muted-foreground">
                    {v.trackingId && (
                      <span className="font-semibold text-primary">
                        {v.trackingId}
                      </span>
                    )}
                    {v.oemName && (
                      <span>• {v.oemName}</span>
                    )}
                    {v.dealerName && (
                      <span className="truncate max-w-[120px] sm:max-w-none">({v.dealerName})</span>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-3 text-center text-xs text-muted-foreground">
              <p className="font-medium text-foreground">No matching vehicle found</p>
              <p className="text-[11px] mt-0.5 text-muted-foreground/80">
                You can still type and submit custom VIN &quot;{value}&quot;
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const DEFAULT_OEM_OPTIONS = [
  "EULER MOTORS",
  "MONTRA ELECTRIC",
  "BAJAJ AUTO",
  "PIAGGIO",
  "JUPITER ELECTRIC MOBILITY",
  "TVS MOTORS",
  "E NEXT MOBILITY",
  "TATA MOTORS",
  "MAHINDRA",
];

const DEFAULT_DEALER_OPTIONS = [
  "Tech UP",
  "Eco Edge",
  "Smart Solution",
  "Sincere Marketing",
  "Bhutani Auto Cap",
  "KK Auto mobile",
  "SHREE BALAJI MOTORS",
  "RAJAN AUTOTECH LLP",
  "ALLIED EV SOLUTIONS",
];

const PRODUCT_CATEGORIES = [
  "All Categories",
  "Cargo Box",
  "Cargo Box / Air Cutter / Battery Box",
  "Cargo Box / Air Cutter",
  "Cargo Box / Battery Box",
  "Garbage Body",
  "Grocery Cart",
  "Food Cart",
];

const normalizeDealerName = (name: string): string => {
  const trimmed = name.trim();
  const lower = trimmed.toLowerCase();
  if (lower === "sincear marketing") return "Sincere Marketing";
  if (lower === "euler moters") return "EULER MOTORS";
  return trimmed;
};

export interface AddVehicleDialogProps {
  onClose: () => void;
  onAdd: (vehicleData: any) => void;
  isOemSubmission?: boolean;
  initialMode?: "received" | "dispatch";
}

const formatForDateTimeLocal = (d?: Date) => {
  const date = d || new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

export function AddVehicleDialog({ onClose, onAdd, isOemSubmission = false, initialMode = "received" }: AddVehicleDialogProps) {
  const [activeMode, setActiveMode] = useState<"received" | "dispatch">(initialMode);
  const { data: vehiclesData } = useVehicles({ pageSize: 1000 });
  const vehiclesList: Vehicle[] = Array.isArray(vehiclesData) ? vehiclesData : (vehiclesData?.items ?? []);
  const updateVehicleMutation = useUpdateVehicle();

  const [customOems, setCustomOems] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("custom_oem_names");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [customDealers, setCustomDealers] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("custom_dealer_names");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [showAddOemModal, setShowAddOemModal] = useState(false);
  const [newOemInput, setNewOemInput] = useState("");

  const [showAddDealerModal, setShowAddDealerModal] = useState(false);
  const [newDealerInput, setNewDealerInput] = useState("");

  const oemOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    DEFAULT_OEM_OPTIONS.forEach((o) => {
      const trimmed = o.trim();
      if (trimmed) map.set(trimmed.toLowerCase(), trimmed);
    });
    customOems.forEach((o) => {
      const trimmed = o.trim();
      if (trimmed) map.set(trimmed.toLowerCase(), trimmed);
    });
    vehiclesList.forEach((v) => {
      const trimmed = (v.oemName || "").trim();
      if (trimmed) map.set(trimmed.toLowerCase(), trimmed);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [customOems, vehiclesList]);

  const dealerOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    DEFAULT_DEALER_OPTIONS.forEach((d) => {
      const trimmed = d.trim();
      if (trimmed) map.set(trimmed.toLowerCase(), trimmed);
    });
    customDealers.forEach((d) => {
      const normalized = normalizeDealerName(d);
      if (normalized) map.set(normalized.toLowerCase(), normalized);
    });
    vehiclesList.forEach((v) => {
      const normalized = normalizeDealerName(v.dealerName || "");
      if (normalized) map.set(normalized.toLowerCase(), normalized);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [customDealers, vehiclesList]);

  const handleAddOem = (nameToAdd?: string) => {
    const name = (nameToAdd || newOemInput).trim();
    if (!name) {
      toast.error("Please enter OEM Name");
      return;
    }
    if (!customOems.includes(name) && !DEFAULT_OEM_OPTIONS.includes(name)) {
      const updated = [...customOems, name];
      setCustomOems(updated);
      try {
        localStorage.setItem("custom_oem_names", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
    setForm((f) => ({ ...f, oemName: name, oemNameOther: "" }));
    setNewOemInput("");
    setShowAddOemModal(false);
    toast.success(`OEM "${name}" added and selected!`);
  };

  const handleAddDealer = (nameToAdd?: string) => {
    const name = (nameToAdd || newDealerInput).trim();
    if (!name) {
      toast.error("Please enter Dealer Name");
      return;
    }
    if (!customDealers.includes(name) && !DEFAULT_DEALER_OPTIONS.includes(name)) {
      const updated = [...customDealers, name];
      setCustomDealers(updated);
      try {
        localStorage.setItem("custom_dealer_names", JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
    }
    dealerTouchedRef.current = true;
    setForm((f) => ({ ...f, dealerName: name, dealerNameOther: "" }));
    setNewDealerInput("");
    setShowAddDealerModal(false);
    toast.success(`Dealer "${name}" added and selected!`);
  };

  const queryClient = useQueryClient();
  const [dispatchChassisList, setDispatchChassisList] = useState<string[]>([""]);
  const [isSubmittingDispatch, setIsSubmittingDispatch] = useState(false);
  const dealerTouchedRef = useRef(false);
  const categoryTouchedRef = useRef(false);

  const handleChassisChange = (index: number, val: string) => {
    setDispatchChassisList((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
    if (index === 0) {
      setForm((f) => {
        const updated = { ...f, chassisNumber: val };
        const matched = vehiclesList.find(
          (v) =>
            (v.chassisNumber && v.chassisNumber.trim().toLowerCase() === val.trim().toLowerCase()) ||
            (v.vin && v.vin.trim().toLowerCase() === val.trim().toLowerCase()) ||
            ((v as any).chassis_number && String((v as any).chassis_number).trim().toLowerCase() === val.trim().toLowerCase())
        );
        if (matched) {
          if (!dealerTouchedRef.current && matched.dealerName) {
            updated.dealerName = normalizeDealerName(matched.dealerName);
            updated.dealerNameOther = "";
          }
          if (!categoryTouchedRef.current && matched.productCategory) {
            const matchedCat = matched.productCategory.trim();
            if (PRODUCT_CATEGORIES.slice(1).includes(matchedCat)) {
              updated.productCategory = matchedCat;
              updated.productCategoryOther = "";
            } else {
              updated.productCategory = "Other";
              updated.productCategoryOther = matchedCat;
            }
          }
          if (!updated.oemName && matched.oemName) updated.oemName = matched.oemName;
        }
        return updated;
      });
    }
  };

  const handleAddChassisRow = () => {
    setDispatchChassisList((prev) => [...prev, ""]);
  };

  const handleRemoveChassisRow = (index: number) => {
    setDispatchChassisList((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : [""];
    });
  };

  const [form, setForm] = useState({
    vehicleNumber: "",
    platformNumber: "",
    vin: "",
    chassisNumber: "",
    oemName: "",
    oemNameOther: "",
    dealerName: "",
    dealerNameOther: "",
    modelName: "",
    modelNameOther: "",
    vehicleType: "",
    vehicleTypeOther: "",
    productCategory: "Cargo Box",
    productCategoryOther: "",
    priority: "normal" as Priority,
    receivedDate: formatForDateTimeLocal(),
    estimatedDelivery: "",
    notes: "",
    // Logistics Fields
    driverName: "",
    driverMobileNumber: "",
    transportCompany: "",
    truckNumber: "",
    lrNumber: "",
    invoiceNumber: "",
    dispatchChallanNumber: "",
    dispatchDateTime: formatForDateTimeLocal(),
    expectedArrivalDateTime: "",
    documentsUrl: "", // Mock URL
    remarks: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (activeMode === "dispatch") {
      const cleanedChassis = dispatchChassisList
        .map((c) => c.trim())
        .filter((c) => c.length > 0);

      if (cleanedChassis.length === 0) {
        toast.error("Please enter at least one Chassis / VIN Number.");
        return;
      }

      // Check for duplicate chassis entered in form
      const seen = new Set<string>();
      const formDuplicates: string[] = [];
      for (const c of cleanedChassis) {
        const lower = c.toLowerCase();
        if (seen.has(lower)) {
          formDuplicates.push(c);
        } else {
          seen.add(lower);
        }
      }
      if (formDuplicates.length > 0) {
        toast.error(`Duplicate chassis entered in form: ${formDuplicates.join(", ")}`);
        return;
      }

      if (!form.driverName.trim()) {
        toast.error("Please enter Driver Name.");
        return;
      }
      if (!form.driverMobileNumber.trim() || !/^\d{10}$/.test(form.driverMobileNumber.trim())) {
        toast.error("Please enter a valid 10-digit Driver Mobile Number.");
        return;
      }

      const finalDealerName =
        form.dealerName === "Other" ? form.dealerNameOther.trim() : form.dealerName.trim();
      const finalProductCategory =
        form.productCategory === "Other" ? form.productCategoryOther.trim() : form.productCategory.trim();

      if (form.dealerName === "Other" && !finalDealerName) {
        toast.error("Please enter Dealer Name.");
        return;
      }
      if (form.productCategory === "Other" && !finalProductCategory) {
        toast.error("Please enter Product Category.");
        return;
      }

      setIsSubmittingDispatch(true);
      const isoDispatchTime = form.dispatchDateTime
        ? new Date(form.dispatchDateTime).toISOString()
        : new Date().toISOString();

      try {
        const promises = cleanedChassis.map(async (chassis) => {
          const lower = chassis.toLowerCase();
          const duplicate = vehiclesList.find(
            (v) =>
              (v.chassisNumber && v.chassisNumber.trim().toLowerCase() === lower) ||
              (v.vin && v.vin.trim().toLowerCase() === lower) ||
              ((v as any).chassis_number && String((v as any).chassis_number).trim().toLowerCase() === lower)
          );

          if (duplicate) {
            return await vehiclesApi.update(duplicate.id, {
              current_stage: "dispatch",
              progress_percent: 100,
              transport_company: form.transportCompany || undefined,
              truck_number: form.truckNumber || undefined,
              driver_name: form.driverName || undefined,
              driver_mobile_number: form.driverMobileNumber || undefined,
              dispatch_challan_number: form.dispatchChallanNumber || undefined,
              invoice_number: form.invoiceNumber || undefined,
              lr_number: form.lrNumber || undefined,
              dealer_name: finalDealerName || duplicate.dealerName || undefined,
              product_category: finalProductCategory || duplicate.productCategory || undefined,
              dispatch_date_time: isoDispatchTime,
              documents_url: form.documentsUrl || undefined,
              remarks: form.remarks || undefined,
            });
          } else {
            const now = new Date().toISOString();
            const trackingId = `FF-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
            const combinedNotes = [
              `Chassis Number: ${chassis}`,
              finalDealerName ? `Dealer Name: ${finalDealerName}` : "",
              form.truckNumber ? `Truck Number: ${form.truckNumber}` : "",
              form.dispatchChallanNumber ? `Challan: ${form.dispatchChallanNumber}` : "",
              form.notes,
            ]
              .filter(Boolean)
              .join("\n");

            return await vehiclesApi.create({
              trackingId,
              vehicleNumber: chassis,
              chassisNumber: chassis,
              vin: chassis,
              oemName: form.oemName || "Default OEM",
              dealerName: finalDealerName || undefined,
              productCategory: finalProductCategory || "Cargo Box",
              priority: form.priority,
              currentStage: "dispatch",
              assignedWorkerIds: [],
              receivedAt: now,
              estimatedDelivery: now,
              progressPercent: 100,
              notes: combinedNotes,

              driverName: form.driverName || undefined,
              driverMobileNumber: form.driverMobileNumber || undefined,
              transportCompany: form.transportCompany || undefined,
              truckNumber: form.truckNumber || undefined,
              lrNumber: form.lrNumber || undefined,
              invoiceNumber: form.invoiceNumber || undefined,
              dispatchChallanNumber: form.dispatchChallanNumber || undefined,
              dispatchDateTime: isoDispatchTime,
              documentsUrl: form.documentsUrl || undefined,
              remarks: form.remarks || undefined,
            });
          }
        });

        const results = await Promise.allSettled(promises);
        const succeeded = results.filter((r) => r.status === "fulfilled");
        const failed = results.filter((r) => r.status === "rejected");

        await queryClient.invalidateQueries({ queryKey: ["vehicles"] });
        await queryClient.invalidateQueries({ queryKey: ["dispatchRecords"] });
        await queryClient.invalidateQueries({ queryKey: ["dispatch_records"] });

        if (failed.length === 0) {
          if (cleanedChassis.length === 1) {
            toast.success(`Vehicle ${cleanedChassis[0]} dispatched successfully!`);
          } else {
            toast.success(
              `${cleanedChassis.length} vehicles dispatched successfully under Challan ${form.dispatchChallanNumber || "N/A"}!`
            );
          }
          onClose();
        } else if (succeeded.length > 0) {
          toast.warning(`${succeeded.length} vehicles dispatched, but ${failed.length} failed.`);
          onClose();
        } else {
          const firstErr: any = (failed[0] as PromiseRejectedResult).reason;
          toast.error(firstErr?.response?.data?.detail || "Failed to dispatch vehicle(s).");
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to dispatch vehicle(s)");
      } finally {
        setIsSubmittingDispatch(false);
      }
      return;
    }

    const chassisVal = (form.chassisNumber || form.vin || "").trim().toLowerCase();
    if (chassisVal) {
      const duplicate = vehiclesList.find(
        (v) =>
          (v.chassisNumber && v.chassisNumber.trim().toLowerCase() === chassisVal) ||
          (v.vin && v.vin.trim().toLowerCase() === chassisVal) ||
          ((v as any).chassis_number && String((v as any).chassis_number).trim().toLowerCase() === chassisVal)
      );
      if (duplicate) {
        toast.error(`Chassis Number '${form.chassisNumber || form.vin}' already exists in the system (Tracking ID: ${duplicate.trackingId})! Duplicate receiving is not allowed.`);
        return;
      }
    }
    
    const finalOemName = form.oemName === "Other" ? form.oemNameOther : form.oemName;
    const finalDealerName = form.dealerName === "Other" ? form.dealerNameOther : form.dealerName;
    const finalModelName = form.modelName === "Other" ? form.modelNameOther : form.modelName;
    const finalVehicleType = form.vehicleType === "Other" ? form.vehicleTypeOther : form.vehicleType;
    const finalProductCategory = form.productCategory === "Other" ? form.productCategoryOther : form.productCategory;

    // Manual validation for custom select and 'Other' fields (only if Received mode or OEM)
    if (activeMode === "received" || isOemSubmission) {
      if (!finalModelName) {
        alert("Please select or enter a Model Name.");
        return;
      }
      if (form.dealerName === "Other" && !form.dealerNameOther) {
        alert("Please enter Dealer Name.");
        return;
      }
      if (form.vehicleType === "Other" && !form.vehicleTypeOther) {
        alert("Please enter Vehicle Type.");
        return;
      }
      if (form.productCategory === "Other" && !form.productCategoryOther) {
        alert("Please enter Product Category.");
        return;
      }
    }

    const now = new Date().toISOString();
    const trackingId = `FF-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;

    const combinedNotes = [
      form.chassisNumber ? `Chassis Number: ${form.chassisNumber}` : "",
      form.vin ? `VIN: ${form.vin}` : "",
      finalDealerName ? `Dealer Name: ${finalDealerName}` : "",
      finalModelName ? `Model Name: ${finalModelName}` : "",
      finalVehicleType ? `Vehicle Type: ${finalVehicleType}` : "",
      form.notes
    ].filter(Boolean).join("\n");

    const targetStage = isOemSubmission ? "oem" : "received";

    onAdd({
      trackingId,
      vehicleNumber: form.chassisNumber || trackingId,
      oemName: finalOemName || "Default OEM",
      productCategory: finalProductCategory || "Cargo Box",
      priority: form.priority,
      currentStage: targetStage,
      assignedWorkerIds: [],
      receivedAt: form.receivedDate ? new Date(form.receivedDate).toISOString() : now,
      estimatedDelivery: form.estimatedDelivery
        ? new Date(form.estimatedDelivery).toISOString()
        : new Date(Date.now() + 7 * 86400000).toISOString(),
      progressPercent: 0,
      notes: combinedNotes,
      
      // Logistics Fields
      driverName: form.driverName || undefined,
      driverMobileNumber: form.driverMobileNumber || undefined,
      transportCompany: form.transportCompany || undefined,
      truckNumber: form.truckNumber || undefined,
      lrNumber: form.lrNumber || undefined,
      invoiceNumber: form.invoiceNumber || undefined,
      dispatchChallanNumber: form.dispatchChallanNumber || undefined,
      dispatchDateTime: form.dispatchDateTime ? new Date(form.dispatchDateTime).toISOString() : undefined,
      expectedArrivalDateTime: form.expectedArrivalDateTime ? new Date(form.expectedArrivalDateTime).toISOString() : undefined,
      documentsUrl: form.documentsUrl || undefined,
      remarks: form.remarks || undefined,

      // Verification fields matching OEM input
      platformNumber: form.platformNumber || undefined,
      chassisNumber: form.chassisNumber || undefined,
      vin: form.vin || undefined,
      dealerName: finalDealerName || undefined,
      vehicleModel: finalModelName || undefined,
      vehicleType: finalVehicleType || undefined,
      submittedByOem: finalOemName || undefined,
      submittedAt: now,
    });
    onClose();
  };

  const inputCls =
    "w-full bg-muted/50 border border-input rounded-lg px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/60 transition-all";
  const labelCls = "text-xs font-medium text-muted-foreground mb-1.5 block";

  const renderDealerSelectField = (required: boolean) => (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-medium text-muted-foreground block">
          Dealer Name {required ? "*" : ""}
        </label>
        <button
          type="button"
          onClick={() => setShowAddDealerModal(true)}
          className="text-xs text-primary font-medium hover:underline flex items-center gap-1 cursor-pointer"
        >
          <Plus size={13} />
          <span>Add New Dealer</span>
        </button>
      </div>
      <div className="relative">
        <select
          required={required}
          value={form.dealerName}
          onChange={(e) => {
            const val = e.target.value;
            if (val === "__ADD_NEW__") {
              setShowAddDealerModal(true);
            } else {
              dealerTouchedRef.current = val !== "";
              setForm((f) => ({ ...f, dealerName: val }));
            }
          }}
          className={cn(inputCls, "appearance-none pr-7")}
        >
          <option value="">Select Dealer</option>
          {dealerOptions.map((dealer) => (
            <option key={dealer} value={dealer}>
              {dealer}
            </option>
          ))}
          <option value="Other">Other</option>
          <option value="__ADD_NEW__" className="font-semibold text-primary">
            + Add New Dealer...
          </option>
        </select>
        <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
      </div>
      {form.dealerName === "Other" && (
        <input
          required
          placeholder="Enter Dealer Name"
          value={form.dealerNameOther}
          onChange={(e) => setForm((f) => ({ ...f, dealerNameOther: e.target.value }))}
          className={cn(inputCls, "mt-2")}
        />
      )}
    </div>
  );

  const renderProductCategoryField = (required: boolean) => (
    <div>
      <label className={labelCls}>Product Category {required ? "*" : ""}</label>
      <div className="relative">
        <select
          required={required}
          value={form.productCategory}
          onChange={(e) => {
            categoryTouchedRef.current = true;
            setForm((f) => ({ ...f, productCategory: e.target.value }));
          }}
          className={cn(inputCls, "appearance-none pr-7")}
        >
          {PRODUCT_CATEGORIES.slice(1).map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
          <option value="Other">Other</option>
        </select>
        <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
      </div>
      {form.productCategory === "Other" && (
        <input
          required
          placeholder="Enter Product Category"
          value={form.productCategoryOther}
          onChange={(e) => setForm((f) => ({ ...f, productCategoryOther: e.target.value }))}
          className={cn(inputCls, "mt-2")}
        />
      )}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex-none flex items-center justify-between px-5 py-4 border-b border-border bg-card rounded-t-2xl">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              {activeMode === "dispatch" ? "Add Dispatch Vehicle" : "Add Received Vehicle"}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              {activeMode === "dispatch" ? "Enter dispatch & logistics details for vehicle dispatch" : "New vehicle to Received queue"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Mode Switch Tabs */}
            <div className="bg-muted p-1 rounded-lg flex items-center gap-1 border border-border">
              <button
                type="button"
                onClick={() => setActiveMode("received")}
                className={cn(
                  "px-3 py-1 text-xs font-semibold rounded-md transition-all",
                  activeMode === "received" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Received
              </button>
              <button
                type="button"
                onClick={() => setActiveMode("dispatch")}
                className={cn(
                  "px-3 py-1 text-xs font-semibold rounded-md transition-all",
                  activeMode === "dispatch" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                Dispatch
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground transition-colors"
              aria-label="Close"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Section: Basic Vehicle Details (Shown when Mode === 'received') */}
            {activeMode === "received" && (
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3 pb-1 border-b border-border/50">Vehicle Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelCls}>VIN</label>
                    <input
                      placeholder="VIN-123456789"
                      value={form.vin}
                      onChange={(e) => setForm((f) => ({ ...f, vin: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Chassis Number *</label>
                    <input
                      required
                      placeholder="CH-98765"
                      value={form.chassisNumber}
                      onChange={(e) => setForm((f) => ({ ...f, chassisNumber: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className={labelCls}>OEM Name *</label>
                  <button
                    type="button"
                    onClick={() => setShowAddOemModal(true)}
                    className="text-xs text-primary font-medium hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} />
                    <span>Add New OEM</span>
                  </button>
                </div>
                <div className="relative">
                  <select
                    required
                    value={form.oemName}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__ADD_NEW__") {
                        setShowAddOemModal(true);
                      } else {
                        setForm((f) => ({ ...f, oemName: val }));
                      }
                    }}
                    className={cn(inputCls, "appearance-none pr-7")}
                  >
                    <option value="">Select OEM</option>
                    {oemOptions.map((oem) => (
                      <option key={oem} value={oem}>
                        {oem}
                      </option>
                    ))}
                    <option value="Other">Other</option>
                    <option value="__ADD_NEW__" className="font-semibold text-primary">
                      + Add New OEM...
                    </option>
                  </select>
                  <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                </div>
                {form.oemName === "Other" && (
                  <input
                    required
                    placeholder="Enter OEM Name"
                    value={form.oemNameOther}
                    onChange={(e) => setForm((f) => ({ ...f, oemNameOther: e.target.value }))}
                    className={cn(inputCls, "mt-2")}
                  />
                )}
              </div>
            
              {renderDealerSelectField(true)}

                <div>
                  <label className={labelCls}>Model Name *</label>
                  <CustomModelSelect 
                    value={form.modelName} 
                    onChange={(val) => setForm(f => ({ ...f, modelName: val }))} 
                  />
                  {form.modelName === "Other" && (
                    <input
                      required
                      placeholder="Enter Model Name"
                      value={form.modelNameOther}
                      onChange={(e) => setForm((f) => ({ ...f, modelNameOther: e.target.value }))}
                      className={cn(inputCls, "mt-2")}
                    />
                  )}
                </div>

                <div>
                  <label className={labelCls}>Vehicle Type *</label>
                  <div className="relative">
                    <select
                      required
                      value={form.vehicleType}
                      onChange={(e) => setForm((f) => ({ ...f, vehicleType: e.target.value }))}
                      className={cn(inputCls, "appearance-none pr-7")}
                    >
                      <option value="">Select type</option>
                      <option value="3 wheeler">3 wheeler</option>
                      <option value="4 wheeler">4 wheeler</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  </div>
                  {form.vehicleType === "Other" && (
                    <input
                      placeholder="Enter Vehicle Type"
                      value={form.vehicleTypeOther}
                      onChange={(e) => setForm((f) => ({ ...f, vehicleTypeOther: e.target.value }))}
                      className={cn(inputCls, "mt-2")}
                    />
                  )}
                </div>
                
                {renderProductCategoryField(true)}

                <div>
                  <label className={labelCls}>Priority</label>
                  <div className="relative">
                    <select
                      value={form.priority}
                      onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as Priority }))}
                      className={cn(inputCls, "appearance-none pr-7")}
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                    <ChevronDown size={12} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  </div>
                </div>
                
                <div>
                  <label className={labelCls}>Received Date & Time</label>
                  <input
                    type="datetime-local"
                    value={form.receivedDate}
                    onChange={(e) => setForm((f) => ({ ...f, receivedDate: e.target.value }))}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className={labelCls}>Estimated Delivery</label>
                  <input
                    type="datetime-local"
                    value={form.estimatedDelivery}
                    onChange={(e) => setForm((f) => ({ ...f, estimatedDelivery: e.target.value }))}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
            )}

            {/* Section: Logistics Details (Shown when Mode === 'dispatch') */}
            {activeMode === "dispatch" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1 border-b border-border/50">
                  <h3 className="text-sm font-semibold text-foreground">Logistics & Dispatch Information</h3>
                  {form.dispatchChallanNumber && (
                    <span className="text-xs text-muted-foreground">
                      Challan: <strong className="text-foreground">{form.dispatchChallanNumber}</strong>
                    </span>
                  )}
                </div>

                {/* Multi-Chassis Section */}
                <div className="bg-muted/30 border border-border/70 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-semibold text-foreground">
                          Chassis / VIN Number(s) *
                        </label>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {dispatchChassisList.length} {dispatchChassisList.length > 1 ? "Vehicles" : "Vehicle"} (Same Challan)
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddChassisRow}
                      className="px-2.5 py-1 text-xs font-medium bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-95 shrink-0"
                    >
                      <Plus size={13} />
                      <span>Add More Chassis</span>
                    </button>
                  </div>

                  <div className="space-y-2 pt-1">
                    {dispatchChassisList.map((chassisVal, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-muted-foreground/80 w-6 text-center shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="flex-1">
                          <ChassisCombobox
                            value={chassisVal}
                            onChange={(val) => handleChassisChange(idx, val)}
                            vehiclesList={vehiclesList}
                            placeholder={idx === 0 ? "Enter or select Chassis / VIN (e.g. MD9EAAAD26J217032)" : `Chassis / VIN #${idx + 1}`}
                            inputCls={inputCls}
                          />
                        </div>
                        {dispatchChassisList.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveChassisRow(idx)}
                            className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer shrink-0"
                            title="Remove this chassis"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderDealerSelectField(false)}
                  {renderProductCategoryField(true)}
                  <div>
                    <label className={labelCls}>Truck Number</label>
                    <input
                      placeholder="e.g. MH-12-AB-3456"
                      value={form.truckNumber}
                      onChange={(e) => setForm((f) => ({ ...f, truckNumber: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Driver Name *</label>
                    <input
                      required
                      placeholder="Driver's Full Name"
                      value={form.driverName}
                      onChange={(e) => setForm((f) => ({ ...f, driverName: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Driver Mobile Number *</label>
                    <input
                      required
                      type="tel"
                      maxLength={10}
                      pattern="\d{10}"
                      title="Mobile number must be exactly 10 digits"
                      placeholder="10-digit mobile number"
                      value={form.driverMobileNumber}
                      onChange={(e) => setForm((f) => ({ ...f, driverMobileNumber: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>LR Number</label>
                    <input
                      placeholder="Enter LR Number"
                      value={form.lrNumber}
                      onChange={(e) => setForm((f) => ({ ...f, lrNumber: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Invoice Number</label>
                    <input
                      placeholder="Enter Invoice Number"
                      value={form.invoiceNumber}
                      onChange={(e) => setForm((f) => ({ ...f, invoiceNumber: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Dispatch Challan Number</label>
                    <input
                      placeholder="Enter Challan Number"
                      value={form.dispatchChallanNumber}
                      onChange={(e) => setForm((f) => ({ ...f, dispatchChallanNumber: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Dispatch Date & Time</label>
                    <input
                      type="datetime-local"
                      value={form.dispatchDateTime}
                      onChange={(e) => setForm((f) => ({ ...f, dispatchDateTime: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <DocumentUploadWithCamera
                      label="Documents Upload"
                      value={form.documentsUrl}
                      onChange={(file, fileName) => {
                        setForm((f) => ({ ...f, documentsUrl: fileName || "" }));
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Notes</label>
                <textarea
                  rows={2}
                  placeholder="Special instructions or notes..."
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  className={cn(inputCls, "resize-none")}
                />
              </div>
              <div>
                <label className={labelCls}>Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Additional remarks..."
                  value={form.remarks}
                  onChange={(e) => setForm((f) => ({ ...f, remarks: e.target.value }))}
                  className={cn(inputCls, "resize-none")}
                />
              </div>
            </div>
          </div>

          <div className="flex-none flex gap-2.5 border-t border-border/50 p-4 bg-card rounded-b-2xl">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-muted text-muted-foreground hover:bg-muted/80 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateVehicleMutation.isPending || isSubmittingDispatch}
              className={cn(
                "flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed",
                activeMode === "dispatch"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              )}
            >
              {isSubmittingDispatch ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Dispatching Vehicles...</span>
                </>
              ) : activeMode === "dispatch" ? (
                <>
                  <Truck size={15} />
                  <span>
                    {dispatchChassisList.filter((c) => c.trim().length > 0).length > 1
                      ? `Dispatch ${dispatchChassisList.filter((c) => c.trim().length > 0).length} Vehicles`
                      : "Dispatch Vehicle"}
                  </span>
                </>
              ) : isOemSubmission ? (
                "Submit Dispatch"
              ) : (
                "Add Vehicle"
              )}
            </button>
          </div>
        </form>
      </motion.div>

      {/* Quick Add OEM Modal */}
      <AnimatePresence>
        {showAddOemModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border rounded-xl p-5 w-full max-w-sm shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground">Add New OEM</h3>
                <button
                  type="button"
                  onClick={() => setShowAddOemModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">OEM Name</label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. HERO ELECTRIC"
                  value={newOemInput}
                  onChange={(e) => setNewOemInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddOem();
                    }
                  }}
                  className="w-full bg-muted/50 border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddOemModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-muted text-muted-foreground hover:bg-muted/80"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleAddOem()}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Add & Select
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Quick Add Dealer Modal */}
      <AnimatePresence>
        {showAddDealerModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-card border border-border rounded-xl p-5 w-full max-w-sm shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-foreground">Add New Dealer</h3>
                <button
                  type="button"
                  onClick={() => setShowAddDealerModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Dealer Name</label>
                <input
                  type="text"
                  autoFocus
                  placeholder="e.g. ROHAN MOTORS"
                  value={newDealerInput}
                  onChange={(e) => setNewDealerInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddDealer();
                    }
                  }}
                  className="w-full bg-muted/50 border border-input rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddDealerModal(false)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-muted text-muted-foreground hover:bg-muted/80"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleAddDealer()}
                  className="px-4 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  Add & Select
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
