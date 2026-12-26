"use client";

import "@puckeditor/core/no-external.css";
import type { Data } from "@puckeditor/core";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { EMPTY_PAGE_BLOCKS, puckConfig, type PageBlocks } from "@/lib/puck-config";

const Puck = dynamic(() => import("@puckeditor/core").then((module) => module.Puck), {
  ssr: false,
  loading: () => <div className="p-4 text-sm text-zinc-500">Loading Puck Editor...</div>,
});

export function PuckField({
  name,
  label,
  initialData,
}: {
  name: string;
  label: string;
  initialData: PageBlocks | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [initial] = useState<Data>(() => (initialData ?? EMPTY_PAGE_BLOCKS) as unknown as Data);
  const [serialized, setSerialized] = useState(() =>
    initialData ? JSON.stringify(initialData) : "",
  );

  function commit(data: Data) {
    const json = JSON.stringify(data);
    if (inputRef.current) inputRef.current.value = json;
    setSerialized(json);
  }

  return (
    <div className="grid min-w-0 gap-1 text-sm" ref={containerRef}>
      <div className="min-w-0 overflow-hidden rounded border border-wp-border">
        <Puck
          config={puckConfig}
          data={initial}
          headerTitle={label}
          height="70vh"
          onChange={commit}
          onPublish={(data) => {
            commit(data);
            containerRef.current?.closest("form")?.requestSubmit();
          }}
        />
      </div>
      <input type="hidden" name={name} ref={inputRef} value={serialized} readOnly />
    </div>
  );
}
