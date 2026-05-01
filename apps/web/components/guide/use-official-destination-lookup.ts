"use client";

import { useMemo, useState } from "react";

import { getFirebaseAppCheckToken } from "@/lib/firebase/app-check";
import type { OfficialGroundingDestinationOption } from "@/lib/google-services/maps-places";

import type { OfficialDestinationLookupResponse } from "./polling-location-types";

export function useOfficialDestinationLookup(options: OfficialGroundingDestinationOption[]) {
  const [selectedRecordId, setSelectedRecordId] = useState(options[0]?.recordId ?? "");
  const [lookupResult, setLookupResult] = useState<OfficialDestinationLookupResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const selectedOption = useMemo(
    () => options.find((option) => option.recordId === selectedRecordId),
    [options, selectedRecordId],
  );

  function selectRecord(nextRecordId: string) {
    setSelectedRecordId(nextRecordId);
    setLookupResult(null);
    setErrorMessage(null);
  }

  async function lookupOfficialDestination() {
    if (!selectedRecordId) {
      setErrorMessage("Select an official destination before checking Google Places.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const appCheckToken = await getFirebaseAppCheckToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (appCheckToken) {
        headers["x-firebase-appcheck"] = appCheckToken;
      }

      const response = await fetch("/api/official-destination-place", {
        method: "POST",
        headers,
        body: JSON.stringify({ recordId: selectedRecordId }),
      });
      const payload = (await response.json()) as OfficialDestinationLookupResponse & {
        error?: string;
      };

      if (!response.ok) {
        setLookupResult(payload.status ? payload : null);
        setErrorMessage(payload.error ?? "Official destination lookup failed.");
        return;
      }

      setLookupResult(payload);
    } catch {
      setErrorMessage("Official destination lookup failed before Google Places could respond.");
    } finally {
      setIsLoading(false);
    }
  }

  return {
    errorMessage,
    isLoading,
    lookupOfficialDestination,
    lookupResult,
    selectedOption,
    selectedRecordId,
    selectRecord,
  };
}
