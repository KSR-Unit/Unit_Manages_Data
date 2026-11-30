'use client';

import React from 'react';
import type { ModuleFieldSchema } from '@/types/domain';
import { HybridFileField } from '@/components/ui/HybridFileField';

interface DynamicFormFieldProps {
  field: ModuleFieldSchema;
  value: any;
  onChange: (name: string, value: any) => void;
  folderPrefix: string;
  userId: string;
  dynamicOptions?: string[];
  datalistOptions?: string[];
  onCertificateScan?: (base64: string, mimeType: string) => Promise<void>;
  scanningCert?: boolean;
}

export function DynamicFormField({
  field,
  value,
  onChange,
  folderPrefix,
  userId,
  dynamicOptions,
  datalistOptions = [],
  onCertificateScan,
  scanningCert,
}: DynamicFormFieldProps) {
  const inputId = `fld-${field.name}`;

  if (field.type === 'file') {
    return (
      <HybridFileField
        label={field.label}
        value={value || ''}
        onChange={(url) => onChange(field.name, url)}
        folderPrefix={folderPrefix}
        userId={userId}
        onCertificateScan={onCertificateScan}
        scanningCert={scanningCert}
      />
    );
  }

  if (field.type === 'radio') {
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-slate-800">
          {field.label} {field.required && <span className="text-red-600">*</span>}
        </legend>
        <div className="grid grid-cols-2 gap-2.5">
          {(field.options || []).map((opt) => {
            const checked = value === opt.value;
            return (
              <label
                key={opt.value}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold transition ${
                  checked
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name={field.name}
                  value={opt.value}
                  required={field.required}
                  checked={checked}
                  onChange={() => onChange(field.name, opt.value)}
                  className="h-4.5 w-4.5 accent-blue-600"
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    );
  }

  const selectChoices = dynamicOptions
    ? dynamicOptions.map((s) => ({ value: s, label: s }))
    : field.options || [];

  return (
    <div className="space-y-1">
      <label htmlFor={inputId} className="block text-sm font-semibold text-slate-800">
        {field.label} {field.required && <span className="text-red-600">*</span>}
      </label>

      {field.type === 'textarea' ? (
        <textarea
          id={inputId}
          name={field.name}
          rows={3}
          required={field.required}
          placeholder={field.placeholder}
          value={value ?? ''}
          onChange={(e) => onChange(field.name, e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      ) : field.type === 'select' ? (
        <select
          id={inputId}
          name={field.name}
          required={field.required}
          value={value ?? ''}
          onChange={(e) => onChange(field.name, e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
        >
          <option value="">-- กรุณาเลือก --</option>
          {selectChoices.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : field.type === 'datalist' ? (
        <>
          <input
            id={inputId}
            name={field.name}
            list={`${inputId}-list`}
            required={field.required}
            placeholder={field.placeholder}
            value={value ?? ''}
            onChange={(e) => onChange(field.name, e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
          />
          <datalist id={`${inputId}-list`}>
            {datalistOptions.map((opt) => (
              <option key={opt} value={opt} />
            ))}
          </datalist>
        </>
      ) : (
        <input
          id={inputId}
          name={field.name}
          type={field.type}
          inputMode={field.type === 'tel' ? 'tel' : field.type === 'number' ? 'decimal' : undefined}
          required={field.required}
          placeholder={field.placeholder}
          value={value ?? ''}
          onChange={(e) => onChange(field.name, e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      )}
    </div>
  );
}
