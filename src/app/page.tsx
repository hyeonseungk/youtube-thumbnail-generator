"use client";

import {
  Download,
  ImagePlus,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from "lucide-react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

type Thumbnail = {
  id: string;
  dataUrl: string;
};

const CANDIDATE_COUNT = 4;
const MAX_PHRASES = 5;
const MAX_UPLOAD_SIZE = 50 * 1024 * 1024;
const DEFAULT_PERSON_IMAGE_URL = "/api/default-person-image";
const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const QUALITY_OPTIONS = [
  { label: "빠르게", value: "low" },
  { label: "균형", value: "medium" },
  { label: "고품질", value: "high" },
] as const;

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const [portrait, setPortrait] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState(DEFAULT_PERSON_IMAGE_URL);
  const [phrases, setPhrases] = useState([""]);
  const [quality, setQuality] =
    useState<(typeof QUALITY_OPTIONS)[number]["value"]>("medium");
  const [thumbnails, setThumbnails] = useState<Thumbnail[]>([]);
  const [error, setError] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const cleanedPhrases = useMemo(
    () =>
      phrases
        .map((phrase) => phrase.trim())
        .filter(Boolean)
        .slice(0, MAX_PHRASES),
    [phrases],
  );
  const canGenerate =
    cleanedPhrases.length > 0 && !isGenerating;

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      abortControllerRef.current?.abort();
    };
  }, []);

  function setSelectedFile(file: File | null) {
    if (!file) {
      return;
    }

    if (!SUPPORTED_IMAGE_TYPES.has(file.type)) {
      setError("JPG, PNG, WebP 이미지만 업로드할 수 있습니다.");
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE) {
      setError("이미지는 50MB보다 작아야 합니다.");
      return;
    }

    setError("");

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
    setPortrait(file);
  }

  function restoreDefaultImage() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setError("");
    setPortrait(null);
    setPreviewUrl(DEFAULT_PERSON_IMAGE_URL);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] ?? null);
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setSelectedFile(event.dataTransfer.files?.[0] ?? null);
  }

  function updatePhrase(index: number, value: string) {
    setPhrases((current) =>
      current.map((phrase, phraseIndex) =>
        phraseIndex === index ? value : phrase,
      ),
    );
  }

  function addPhrase() {
    setPhrases((current) =>
      current.length >= MAX_PHRASES ? current : [...current, ""],
    );
  }

  function removePhrase(index: number) {
    setPhrases((current) => {
      if (current.length === 1) {
        return [""];
      }

      return current.filter((_, phraseIndex) => phraseIndex !== index);
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (cleanedPhrases.length === 0) {
      return;
    }

    abortControllerRef.current?.abort();
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const body = new FormData();

    if (portrait) {
      body.append("image", portrait);
    }

    body.append("phrases", JSON.stringify(cleanedPhrases));
    body.append("quality", quality);

    setError("");
    setThumbnails([]);
    setIsGenerating(true);

    try {
      const response = await fetch("/api/generate-thumbnails", {
        method: "POST",
        body,
        signal: abortController.signal,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error ?? "썸네일 생성에 실패했습니다.");
      }

      setThumbnails(data.thumbnails ?? []);
    } catch (requestError) {
      if (
        requestError instanceof DOMException &&
        requestError.name === "AbortError"
      ) {
        setError("이미지 생성을 중단했습니다.");
        return;
      }

      setError(
        requestError instanceof Error
          ? requestError.message
          : "썸네일 생성에 실패했습니다.",
      );
    } finally {
      if (abortControllerRef.current === abortController) {
        abortControllerRef.current = null;
      }

      setIsGenerating(false);
    }
  }

  function cancelGeneration() {
    abortControllerRef.current?.abort();
  }

  return (
    <main className="min-h-screen bg-[#f5f6f7] text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">
              AI Thumbnail Studio
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-normal text-zinc-950 sm:text-3xl">
              YouTube 썸네일 생성기
            </h1>
          </div>
          <div className="hidden items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium text-zinc-700 sm:flex">
            <Sparkles className="size-4 text-amber-500" />
            후보 {CANDIDATE_COUNT}개
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[420px_1fr]">
        <form
          className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm"
          onSubmit={handleSubmit}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-normal">입력</h2>
            <span className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
              16:9
            </span>
          </div>

          <div className="mt-5">
            <label className="text-sm font-semibold text-zinc-800">
              인물사진
            </label>
            <button
              type="button"
              className="mt-2 flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-dashed border-zinc-300 bg-zinc-50 text-left transition hover:border-red-300 hover:bg-red-50/40 focus:outline-none focus:ring-2 focus:ring-red-500"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={portrait ? "업로드한 인물사진" : "기본 인물사진"}
                className="h-full w-full object-cover"
              />
            </button>
            <input
              ref={fileInputRef}
              className="hidden"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-semibold text-zinc-500">
                {portrait ? portrait.name : "기본 이미지: michael.png"}
              </span>
              <div className="flex gap-2">
                {portrait ? (
                  <button
                    type="button"
                    className="flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                    onClick={restoreDefaultImage}
                  >
                    <RotateCcw className="size-3.5" />
                    기본 이미지
                  </button>
                ) : null}
                <button
                  type="button"
                  className="flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-3.5" />
                  이미지 변경
                </button>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <label className="text-sm font-semibold text-zinc-800">
                필수 문구
              </label>
              <span className="text-xs font-medium text-zinc-500">
                {cleanedPhrases.length}/{MAX_PHRASES}
              </span>
            </div>

            <div className="mt-2 space-y-2">
              {phrases.map((phrase, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    className="h-11 min-w-0 flex-1 rounded-md border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-red-500 focus:ring-2 focus:ring-red-100"
                    value={phrase}
                    maxLength={36}
                    placeholder={`문구 ${index + 1}`}
                    onChange={(event) => updatePhrase(index, event.target.value)}
                  />
                  <button
                    type="button"
                    className="flex size-11 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                    title="문구 삭제"
                    aria-label="문구 삭제"
                    onClick={() => removePhrase(index)}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-md border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700 disabled:cursor-not-allowed disabled:opacity-45"
              disabled={phrases.length >= MAX_PHRASES}
              onClick={addPhrase}
            >
              <Plus className="size-4" />
              문구 추가
            </button>
          </div>

          <div className="mt-5">
            <label className="text-sm font-semibold text-zinc-800">품질</label>
            <div className="mt-2 grid grid-cols-3 rounded-lg border border-zinc-200 bg-zinc-50 p-1">
              {QUALITY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`h-9 rounded-md text-sm font-semibold transition ${
                    quality === option.value
                      ? "bg-zinc-950 text-white shadow-sm"
                      : "text-zinc-600 hover:bg-white"
                  }`}
                  onClick={() => setQuality(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {error ? (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-red-600 px-4 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
            disabled={!canGenerate}
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                생성 중
              </>
            ) : (
              <>
                <ImagePlus className="size-4" />
                후보 {CANDIDATE_COUNT}개 생성
              </>
            )}
          </button>

          {isGenerating ? (
            <button
              type="button"
              className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-md border border-zinc-300 bg-white px-4 text-sm font-bold text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-500"
              onClick={cancelGeneration}
            >
              <Square className="size-4 fill-current" />
              생성 중단
            </button>
          ) : null}
        </form>

        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-normal">
                후보 이미지
              </h2>
              <p className="mt-1 text-sm font-medium text-zinc-500">
                모델이 문구를 이미지 안에 직접 렌더링합니다.
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {isGenerating
              ? Array.from({ length: CANDIDATE_COUNT }).map((_, index) => (
                  <div
                    key={index}
                    className="aspect-video rounded-lg border border-zinc-200 bg-white shadow-sm"
                  >
                    <div className="flex h-full items-center justify-center">
                      <Loader2 className="size-6 animate-spin text-red-500" />
                    </div>
                  </div>
                ))
              : null}

            {!isGenerating && thumbnails.length === 0 ? (
              <div className="flex aspect-video items-center justify-center rounded-lg border border-zinc-200 bg-white text-sm font-semibold text-zinc-400 shadow-sm md:col-span-2">
                생성된 후보가 여기에 표시됩니다.
              </div>
            ) : null}

            {!isGenerating
              ? thumbnails.map((thumbnail, index) => (
                  <article
                    key={thumbnail.id}
                    className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm"
                  >
                    <div className="aspect-video bg-zinc-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={thumbnail.dataUrl}
                        alt={`썸네일 후보 ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex h-14 items-center justify-between gap-3 px-3">
                      <span className="text-sm font-semibold text-zinc-700">
                        후보 {index + 1}
                      </span>
                      <a
                        className="flex size-9 items-center justify-center rounded-md border border-zinc-200 text-zinc-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-red-500"
                        href={thumbnail.dataUrl}
                        download={`youtube-thumbnail-${index + 1}.jpg`}
                        title="다운로드"
                        aria-label={`후보 ${index + 1} 다운로드`}
                      >
                        <Download className="size-4" />
                      </a>
                    </div>
                  </article>
                ))
              : null}
          </div>
        </section>
      </div>
    </main>
  );
}
