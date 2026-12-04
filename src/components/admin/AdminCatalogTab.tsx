"use client";

import React, { useState } from "react";
import type { ComplaintCategory, ComplaintLocation } from "@/types/campuscare";

export function AdminCatalogTab({
  categories,
  locations,
  onSaveCategory,
  onDeleteCategory,
  onSaveLocation,
  onDeleteLocation,
}: {
  categories: ComplaintCategory[];
  locations: ComplaintLocation[];
  onSaveCategory: (payload: {
    categoryId?: number;
    categoryName: string;
    description: string;
    isActive: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteCategory: (
    categoryId: number
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveLocation: (payload: {
    locationId?: number;
    locationName: string;
    locationDescription: string;
    isActive: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteLocation: (
    locationId: number
  ) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [editingCategory, setEditingCategory] =
    useState<ComplaintCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catActive, setCatActive] = useState(true);
  const [savingCat, setSavingCat] = useState(false);
  const [catError, setCatError] = useState("");

  const [editingLocation, setEditingLocation] =
    useState<ComplaintLocation | null>(null);
  const [locName, setLocName] = useState("");
  const [locDesc, setLocDesc] = useState("");
  const [locActive, setLocActive] = useState(true);
  const [savingLoc, setSavingLoc] = useState(false);
  const [locError, setLocError] = useState("");

  return (
    <div className="admin-two-col equal">
      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Complaint Categories ({categories.length})</h2>
            <p>Active and inactive categories</p>
          </div>
        </div>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #E3E8EF" }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (savingCat) return;
              setSavingCat(true);
              setCatError("");
              const res = await onSaveCategory({
                categoryId: editingCategory?.category_id,
                categoryName: catName,
                description: catDesc,
                isActive: catActive,
              });
              setSavingCat(false);
              if (!res.ok) {
                setCatError(res.error ?? "Unable to save category.");
                return;
              }
              setEditingCategory(null);
              setCatName("");
              setCatDesc("");
              setCatActive(true);
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="cat-name-input">
                {editingCategory
                  ? `Edit Category #${editingCategory.category_id}`
                  : "New Category Name"}
              </label>
              <input
                id="cat-name-input"
                className="form-control"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g. Facilities"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="cat-desc-input">
                Description (Optional)
              </label>
              <input
                id="cat-desc-input"
                className="form-control"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short category description"
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={catActive}
                  onChange={(e) => setCatActive(e.target.checked)}
                />
                Active
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                {editingCategory && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditingCategory(null);
                      setCatName("");
                      setCatDesc("");
                      setCatActive(true);
                      setCatError("");
                    }}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingCat}
                  className="btn btn-primary btn-sm"
                >
                  {savingCat
                    ? "Saving..."
                    : editingCategory
                    ? "Update Category"
                    : "Add Category"}
                </button>
              </div>
            </div>
            {catError && (
              <div
                className="alert alert-danger"
                style={{ marginTop: "12px", marginBottom: 0 }}
              >
                <span>{catError}</span>
              </div>
            )}
          </form>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.category_id}>
                  <td>
                    <strong style={{ display: "block", color: "#060817" }}>
                      {cat.category_name}
                    </strong>
                    {cat.description && (
                      <small style={{ color: "#7A8499" }}>
                        {cat.description}
                      </small>
                    )}
                  </td>
                  <td>
                    <span
                      className={`status-badge ${
                        cat.is_active ? "badge-resolved" : "badge-rejected"
                      }`}
                    >
                      <span className="status-dot" />
                      {cat.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginRight: "6px", padding: "4px 10px" }}
                      onClick={() => {
                        setEditingCategory(cat);
                        setCatName(cat.category_name);
                        setCatDesc(cat.description ?? "");
                        setCatActive(cat.is_active);
                        setCatError("");
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ padding: "4px 10px" }}
                      onClick={async () => {
                        if (
                          !window.confirm(
                            `Delete category "${cat.category_name}"?`
                          )
                        )
                          return;
                        const res = await onDeleteCategory(cat.category_id);
                        if (!res.ok) {
                          setCatError(
                            res.error ?? "Unable to delete category."
                          );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head">
          <div>
            <h2>Campus Locations ({locations.length})</h2>
            <p>Active and inactive locations</p>
          </div>
        </div>
        <div style={{ padding: "20px 24px", borderBottom: "1px solid #E3E8EF" }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (savingLoc) return;
              setSavingLoc(true);
              setLocError("");
              const res = await onSaveLocation({
                locationId: editingLocation?.location_id,
                locationName: locName,
                locationDescription: locDesc,
                isActive: locActive,
              });
              setSavingLoc(false);
              if (!res.ok) {
                setLocError(res.error ?? "Unable to save location.");
                return;
              }
              setEditingLocation(null);
              setLocName("");
              setLocDesc("");
              setLocActive(true);
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="loc-name-input">
                {editingLocation
                  ? `Edit Location #${editingLocation.location_id}`
                  : "New Location Name"}
              </label>
              <input
                id="loc-name-input"
                className="form-control"
                value={locName}
                onChange={(e) => setLocName(e.target.value)}
                placeholder="e.g. Science Building - Room 302"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="loc-desc-input">
                Description (Optional)
              </label>
              <input
                id="loc-desc-input"
                className="form-control"
                value={locDesc}
                onChange={(e) => setLocDesc(e.target.value)}
                placeholder="Building / floor notes"
              />
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={locActive}
                  onChange={(e) => setLocActive(e.target.checked)}
                />
                Active
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                {editingLocation && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditingLocation(null);
                      setLocName("");
                      setLocDesc("");
                      setLocActive(true);
                      setLocError("");
                    }}
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingLoc}
                  className="btn btn-primary btn-sm"
                >
                  {savingLoc
                    ? "Saving..."
                    : editingLocation
                    ? "Update Location"
                    : "Add Location"}
                </button>
              </div>
            </div>
            {locError && (
              <div
                className="alert alert-danger"
                style={{ marginTop: "12px", marginBottom: 0 }}
              >
                <span>{locError}</span>
              </div>
            )}
          </form>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.location_id}>
                  <td>
                    <strong style={{ display: "block", color: "#060817" }}>
                      {loc.location_name}
                    </strong>
                    {loc.location_description && (
                      <small style={{ color: "#7A8499" }}>
                        {loc.location_description}
                      </small>
                    )}
                  </td>
                  <td>
                    <span
                      className={`status-badge ${
                        loc.is_active ? "badge-resolved" : "badge-rejected"
                      }`}
                    >
                      <span className="status-dot" />
                      {loc.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ marginRight: "6px", padding: "4px 10px" }}
                      onClick={() => {
                        setEditingLocation(loc);
                        setLocName(loc.location_name);
                        setLocDesc(loc.location_description ?? "");
                        setLocActive(loc.is_active);
                        setLocError("");
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ padding: "4px 10px" }}
                      onClick={async () => {
                        if (
                          !window.confirm(
                            `Delete location "${loc.location_name}"?`
                          )
                        )
                          return;
                        const res = await onDeleteLocation(loc.location_id);
                        if (!res.ok) {
                          setLocError(
                            res.error ?? "Unable to delete location."
                          );
                        }
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
