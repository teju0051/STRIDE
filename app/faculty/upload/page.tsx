"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowRight,
  Trash2,
} from "lucide-react";
import {
  parseAndValidateStudentCsv,
  SAMPLE_STUDENT_CSV,
} from "@/lib/csvUtils";
import { CsvPreviewRow } from "@/types";
import {
  ChartCard,
  PageHeader,
} from "../../components/dashboard/UiPrimitives";
import { useDashboardTheme } from "../../components/dashboard/ThemeContext";

export default function FacultyUploadPage() {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const { isDark, t } = useDashboardTheme();

  const [dragOver, setDragOver] = useState(false);
  const [filename, setFilename] = useState<string | null>(null);
  const [structuralError, setStructuralError] = useState<string | null>(null);
  const [previewRows, setPreviewRows] = useState<CsvPreviewRow[]>([]);
  const [processing, setProcessing] = useState(false);
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const validRows = previewRows.filter((r) => r.valid && r.parsed);
  const errorRows = previewRows.filter((r) => !r.valid);

  const handleFile = (file: File) => {
    setUploadResult(null);
    setStructuralError(null);
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setStructuralError("Please select a valid .csv file.");
      setPreviewRows([]);
      setFilename(file.name);
      return;
    }

    setFilename(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || "");
      const parsed = parseAndValidateStudentCsv(text);
      if (parsed.structuralError) {
        setStructuralError(parsed.structuralError);
        setPreviewRows([]);
      } else {
        setPreviewRows(parsed.rows);
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_STUDENT_CSV], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stride-sample-students.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleProcess = async () => {
    if (validRows.length === 0) return;
    setProcessing(true);
    setUploadResult(null);
    try {
      const res = await fetch("/api/faculty/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: filename || "uploaded.csv",
          records: validRows.map((r) => r.parsed),
          totalRows: previewRows.length,
          errorCount: errorRows.length,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Upload failed.");
      }
      setUploadResult({
        success: true,
        message: `Processed "${filename}": ${json.inserted} new record(s) added, ${json.updated} updated (${errorRows.length} invalid row(s) skipped). Total students in system: ${json.totalStudents}.`,
      });
      setPreviewRows([]);
    } catch (err) {
      setUploadResult({
        success: false,
        message: err instanceof Error ? err.message : "Failed to process CSV.",
      });
    } finally {
      setProcessing(false);
    }
  };

  const resetAll = () => {
    setFilename(null);
    setPreviewRows([]);
    setStructuralError(null);
    setUploadResult(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Student Data"
        description="Drag & drop anonymized student CSV records, validate schema and preview before saving."
        actions={
          <button
            type="button"
            onClick={handleDownloadSample}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${t.btnGhost}`}
          >
            <Download className="w-3.5 h-3.5" />
            Download Sample CSV
          </button>
        }
      />

      {/* Upload Dropzone */}
      <ChartCard
        title="Step 1 — Select CSV Dataset"
        subtitle="Required: student_id, attendance, exam_marks, assignment_completion • Optional: cohort, subject, test1, test2, test3"
      >
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          onClick={() => fileRef.current?.click()}
          className={`rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition ${
            dragOver
              ? "border-[#E5252A] bg-[#E5252A]/10"
              : `${t.border} ${t.subCardBg} hover:border-[#E5252A]/60`
          }`}
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#E5252A]/15 text-[#ff6b5a] flex items-center justify-center mb-3">
            <UploadCloud className="w-6 h-6" />
          </div>
          <p className={`text-sm font-semibold ${t.heading}`}>
            Drag and drop your CSV file here, or click to browse
          </p>
          <p className={`mt-1 text-xs ${t.mutedText}`}>
            No confidential personal information required — use anonymized Student IDs only.
          </p>
          {filename && (
            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] text-xs font-medium">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              {filename}
            </div>
          )}
        </div>

        {structuralError && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{structuralError}</span>
          </div>
        )}

        {uploadResult && (
          <div
            className={`mt-4 rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
              uploadResult.success
                ? isDark
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-500/40 bg-rose-500/10 text-rose-300"
            }`}
          >
            <div className="flex items-start gap-2.5">
              {uploadResult.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{uploadResult.message}</span>
            </div>
            {uploadResult.success && (
              <Link
                href="/faculty/analytics"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shrink-0"
              >
                View Updated Analytics
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        )}
      </ChartCard>

      {/* Preview Table */}
      {previewRows.length > 0 && (
        <ChartCard
          title="Step 2 — Preview & Validate Records"
          subtitle={`${validRows.length} valid record(s) ready • ${errorRows.length} row(s) with validation errors`}
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetAll}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${t.btnGhost}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
              <button
                type="button"
                disabled={processing || validRows.length === 0}
                onClick={handleProcess}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#E5252A] hover:bg-[#CC1E23] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {processing
                  ? "Processing..."
                  : `Process ${validRows.length} Valid Record(s)`}
              </button>
            </div>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className={`border-b ${t.tableHeader}`}>
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Row</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-left px-4 py-3 font-semibold">Student ID</th>
                  <th className="text-left px-4 py-3 font-semibold">Cohort</th>
                  <th className="text-left px-4 py-3 font-semibold">Attendance</th>
                  <th className="text-left px-4 py-3 font-semibold">Marks</th>
                  <th className="text-left px-4 py-3 font-semibold">Assignments</th>
                  <th className="text-left px-4 py-3 font-semibold">Validation Notes</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${t.divider}`}>
                {previewRows.map((row) => (
                  <tr key={row.rowNumber} className={t.tableHover}>
                    <td className={`px-4 py-3 font-mono ${t.mutedText}`}>#{row.rowNumber}</td>
                    <td className="px-4 py-3">
                      {row.valid ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold text-[10px]">
                          <CheckCircle2 className="w-3 h-3" />
                          Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 font-semibold text-[10px]">
                          <AlertCircle className="w-3 h-3" />
                          Error
                        </span>
                      )}
                    </td>
                    <td className={`px-4 py-3 font-mono font-semibold ${t.heading}`}>
                      {row.parsed?.id || row.raw.student_id || "—"}
                    </td>
                    <td className="px-4 py-3">{row.parsed?.cohort || row.raw.cohort || "—"}</td>
                    <td className="px-4 py-3">{row.parsed ? `${row.parsed.attendance}%` : row.raw.attendance || "—"}</td>
                    <td className="px-4 py-3">{row.parsed ? `${row.parsed.examMarks}%` : row.raw.exam_marks || "—"}</td>
                    <td className="px-4 py-3">
                      {row.parsed ? `${row.parsed.assignmentCompletion}%` : row.raw.assignment_completion || "—"}
                    </td>
                    <td className="px-4 py-3 text-rose-400">
                      {row.errors.length > 0 ? row.errors.join("; ") : "Ready to import"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
      )}
    </div>
  );
}
