"use client";

import { useState } from "react";
import { DATE_FORMATS, TIME_FORMATS, formatNow } from "@/lib/wp-date";
import { useLocale, useMessages } from "./i18n";
import { SettingRow } from "./setting-row";
import { inputClass, muted } from "./styles";

export function DateTimeFields({
  timezone,
  dateFormat,
  timeFormat,
  timezones,
}: {
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  timezones: string[];
}) {
  const messages = useMessages();
  const locale = useLocale();
  const [zone, setZone] = useState(timezone);
  const [date, setDate] = useState(
    DATE_FORMATS.includes(dateFormat as (typeof DATE_FORMATS)[number])
      ? dateFormat
      : DATE_FORMATS[0],
  );
  const [time, setTime] = useState(
    TIME_FORMATS.includes(timeFormat as (typeof TIME_FORMATS)[number])
      ? timeFormat
      : TIME_FORMATS[0],
  );
  const preview = formatNow(`${date} ${time}`, zone, locale);
  return (
    <>
      <SettingRow label={messages.settings.timezone}>
        <select
          className={`${inputClass} max-w-md`}
          name="timezone"
          value={zone}
          onChange={(event) => setZone(event.target.value)}
        >
          {timezones.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </SettingRow>
      <FormatChoice
        label={messages.settings.dateFormat}
        name="dateFormat"
        presets={DATE_FORMATS}
        value={date}
        onChange={setDate}
        zone={zone}
        locale={locale}
      />
      <FormatChoice
        label={messages.settings.timeFormat}
        name="timeFormat"
        presets={TIME_FORMATS}
        value={time}
        onChange={setTime}
        zone={zone}
        locale={locale}
      />
      <SettingRow label={messages.settings.preview}>
        <p className={muted}>{preview}</p>
      </SettingRow>
    </>
  );
}

function FormatChoice({
  label,
  name,
  presets,
  value,
  onChange,
  zone,
  locale,
}: {
  label: string;
  name: string;
  presets: readonly string[];
  value: string;
  onChange: (value: string) => void;
  zone: string;
  locale: string;
}) {
  return (
    <SettingRow label={label}>
      <fieldset className="grid gap-2 text-sm">
        <legend className="sr-only">{label}</legend>
        <input type="hidden" name={name} value={value} />
        {presets.map((preset) => (
          <label key={preset} className="flex items-center gap-2">
            <input
              type="radio"
              name={`${name}Choice`}
              checked={value === preset}
              onChange={() => onChange(preset)}
            />
            <span>{formatNow(preset, zone, locale)}</span>
          </label>
        ))}
      </fieldset>
    </SettingRow>
  );
}
