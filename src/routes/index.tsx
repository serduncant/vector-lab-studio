import { createFileRoute } from "@tanstack/react-router";
import { CanvasStudio } from "@/components/canvas/CanvasStudio";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatusBar } from "@/components/layout/StatusBar";
import { useDeltaE } from "@/hooks/useDeltaE";
import { useSvgOutputs } from "@/hooks/useVectorization";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VECTOR LAB — Vectorización raster a SVG local" },
      { name: "description", content: "Estudio client-side para convertir PNG, JPG y WebP en SVG editable con métricas ΔE Oklab reales." },
      { property: "og:title", content: "VECTOR LAB — Vectorización raster a SVG local" },
      { property: "og:description", content: "Convierte imágenes a SVG optimizado 100% en tu navegador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Studio,
});

function Studio() {
  useSvgOutputs();
  useDeltaE();
  return (
    <div className="dark flex h-screen flex-col bg-background text-foreground">
      <Header />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <CanvasStudio />
      </div>
      <StatusBar />
    </div>
  );
}
