"use client";

/**
 * CryoFlow — Mol* (molstar) 3D volume viewer integration with contour controls.
 *
 * Loaded lazily (next/dynamic, ssr:false) from mol-viewer.tsx so the
 * ~2 MB molstar bundle never enters the main page chunk. The map is
 * fetched through the job outputs API (format=raw) and loaded via the
 * RawData → ParseCcp4 → VolumeFromCcp4 → VolumeRepresentation3D
 * transform chain.
 *
 * Contour (iso) level: the isosurface's isoValue is a Volume.IsoValue —
 * this UI exposes it in σ units (relative), i.e. threshold =
 * mean + relativeValue·sigma. Updates go through a transform-state
 * update on the VolumeRepresentation3D node so undo/history stays intact.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Axis3d, BookOpen, Bookmark, BoxSelect, Camera, Check, ClipboardCopy, CornerDownRight, CopyPlus, Download, FileJson, FilePlus2, FileText, FolderOpen, FolderPlus, Layers, Link2, Loader2, Mountain, Orbit, Pencil, Plus, RefreshCcw, RotateCw, ScanLine, Scissors, TriangleAlert, Upload, Video, X, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  onEscapeClose, openTopSurface, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Kbd } from "@/components/ui/kbd"; // t830 — the door's keymap speaks the one kbd vocabulary (t642)
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { PENDING_SHARE_KEY, PENDING_VIEW_KEY, SAVED_VIEWS_CHANGED_EVENT, SHARE_PAYLOAD_MAX, SharePayload, decodeSharePayload, encodeSharePayload } from "@/lib/view-link";
import { ORTHO_SLICE_EVENT, ORTHO_SLICE_STATE_EVENT, ORTHO_CLIP_STATE_EVENT, ORTHO_FOCUS_EVENT, ORTHO_FOCUS_RESTORE_EVENT, ORTHO_SIGMA_STATE_EVENT, ORTHO_SIGMA_REQUEST_EVENT, ORTHO_SIGMA_SET_EVENT, OBLIQUE_VIEW_EVENT, OBLIQUE_CLIP_EVENT, OBLIQUE_CLIP_STATE_EVENT, OBLIQUE_SHEET_EVENT, OBLIQUE_SHEET_LEGEND_EVENT, OBLIQUE_SHEET_LEGEND_HOVER_EVENT, OBLIQUE_VERB_EVENT, ORTHO_CAMERA_REQUEST_EVENT, ORTHO_CAMERA_STATE_EVENT, OrthoCameraStateDetail, ObliqueVerbDetail } from "./map-ortho-panel";
import { useWorkflowStore } from "@/lib/store";
import { fmtBytes } from "@/lib/relion/disk-usage"; // t1152 — the byte word rides its ONE father (canvas-export's dialect died in the census; the viewer's export toasts now speak the app's one byte word)
import { encodeGifFrames } from "@/lib/gif-export";
import { sanitizeMrcHeader } from "@/lib/mrc-axis";
import { sceneFitChoice, FIT_PATIENCE } from "@/lib/camera-fit"; // t1145 — the camera-fit door's decision core (the unit runs the brain; the mol*-touching hands stay in the embed)
import { canCopyImageToClipboard, copyViewerPng, drawFigureFooter, exportViewerPng, figureFooterHeightPx, figureTitleMeta, viewerFileSlug, viewerFileTimestamp } from "@/lib/viewer-export";
import { downloadBlob } from "@/lib/download";
import { keptIntervalOf, normalizeInterval } from "@/lib/clip-interval"; // t905 — the slab seat: both clip languages answer to one interval editor
import { OBLIQUE_SHEET_ANNOTATION, axisIndex, buildObliqueSheetMesh, densityWindow, dimAlong, obliqueAnchorVox, obliqueCutAnnotation, obliqueDepthVox, obliqueDepthVoice, obliqueNormal, obliqueOffsetPctVoice, obliqueSupportVox, sheetLegendOf, voxelAriaText, voxelAnnotation, voxelIndexOf, voxelIntervalReadout, voxelPlaneVoice, voxelSliderVoice, type SheetLegend, type SheetMeshArrays } from "@/lib/voxel-voice"; // t906/t907 — one honest voice: the slice family speaks the voxel address the ortho tiles speak, the oblique cut speaks its depth along its own normal; t1129 — the cut's face rides the lib's anchor word; t1130 — the face's geometry words (densityWindow, buildObliqueSheetMesh) ride the lib too (the t1122 patchBoxRect precedent: geometry the family shares lives where node can ride it); t1131 — the face's legend is MADE of the mesh arrays (sheetLegendOf), never a second ramp
import { pushContourLevel, readContourHistory, writeContourHistory } from "@/lib/contour-history"; // t1147 — the σ door's memory: the levels the user SETTLED on for THIS map ride back on the next open (the persistence doctrine's own shape: versioned envelope, one off-shape row drops the whole memory, a refusing store degrades to false, absence never written)
import { cropBoxFractions, cropChainOf, cropParentName } from "@/lib/subvolume-catalog"; // t892/t893 — the crop shelf's re-anchor math + provenance witness (the pure well: header geometry in, anchored-box fractions / cut-from name out); t908 — cropChainOf walks the chain UP (each hop the same two-witness law, the trail only as long as its honest hops)
import { downloadText } from "@/lib/download";
// t197: the profile QC report family moved to @/lib/qc-report — the session
// QC report is its second consumer, and the lib is the one honest home
// (mdCell precedent: twins fork, imports don't; importing this component
// from the report page would drag Mol* into a document's chunk).
import {
  agreementVerdict,
  buildProfileReport,
  localAgreement,
  pairwiseAgreement,
  pearson,
  pctAt,
  profileReportFilename,
  rProfile,
  resampleByFraction,
  weakestBand,
  type ReportOverlay,
} from "@/lib/qc-report";
import { MrcImage } from "./mrc-image";
import { STATUS_HEX } from "@/lib/status-style";
import { Color } from "molstar/lib/mol-util/color";
// t908 — the GL era flag: Mol*'s runtime default flips
// failIfMajorPerformanceCaveat ON (AllowMajorPerformanceCaveat defaults to
// false → !false = true in _initViewer), and modern Chrome HONORS the flag
// — a GPU-less host (this QA box, thin servers, CI) gets its context
// REFUSED on SwiftShader and the viewer dies at "WebGL does not seem to
// be available". The volume viewer legitimately runs on software GL
// (SwiftShader renders the isosurface, slower but real), so the embed
// says so by name: allow the caveat. Older Chrome ignored the flag —
// which is why this box's whale rode green for epochs and died the day
// the browser moved. The combo probe (scripts/t908-gl-combos.mjs) holds
// the verdict: caveat:false → OK, caveat:true → NULL, every other attrib
// → OK.
import { PluginConfig } from "molstar/lib/mol-plugin/config";
import "molstar/build/viewer/molstar.css";

interface MolStarEmbedProps {
  jobId: string;
  path: string;
  name: string;
  /** t260 — open with the clip planes anchored on this voxel box (the
   *  "show in parent" door speaks the crop's header language: start fields
   *  + dims, both in the parent's voxel frame). Type-only import — the
   *  mol-viewer module loads THIS module dynamically, so a runtime import
   *  would tie the lazy chunk back to its loader. */
  initialClipBox?: import("./mol-viewer").MolClipBox | null;
}

interface GridStats {
  min: number;
  max: number;
  mean: number;
  sigma: number;
}

/** Mirrors mrc.ts stretchToGray's inversion heuristic: the negative side
 * carries >2× the positive swing → the signal lives below the mean. */
function isInvertedStats(s: GridStats): boolean {
  return (
    Number.isFinite(s.min) &&
    s.min < 0 &&
    -s.min > 2 * Math.max(s.max, Number.EPSILON)
  );
}

type Phase = "loading" | "ready" | "error";

/** free-text hex color entry for the Layers color swatches — accepts with
 *  or without the leading "#" and applies LIVE once six hex digits are
 *  typed (no apply button to hunt for); invalid drafts revert on blur */
function HexSwatchInput({ color, onCommit }: { color: string; onCommit: (hex: string) => void }) {
  const [draft, setDraft] = useState(color);
  const [focused, setFocused] = useState(false);
  // while unfocused the input simply SHOWS the prop — no prop→state sync
  // effect needed (and drafts can never go stale behind the user's back);
  // focusing seeds the draft from the current color, blur drops it
  const shown = focused ? draft : color;
  const m = shown.trim().match(/^#?([0-9a-fA-F]{6})$/);
  const valid = !!m;
  const normalized = m ? `#${m[1].toLowerCase()}` : "";
  // live-apply: the moment the draft parses as a full hex color it IS the
  // surface color — Enter just confirms, blur reverts an invalid draft
  const onChange = (v: string) => {
    setDraft(v);
    const mm = v.trim().match(/^#?([0-9a-fA-F]{6})$/);
    if (mm) onCommit(`#${mm[1].toLowerCase()}`);
  };
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1.5">
      <span
        aria-hidden="true"
        className="size-3 shrink-0 rounded-full ring-1 ring-black/15"
        style={{ backgroundColor: valid ? normalized : color }}
      />
      <input
        value={shown}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => {
          setDraft(color);
          setFocused(true);
        }}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            if (valid) onCommit(normalized);
            (e.target as HTMLInputElement).blur();
          }
          if (e.key === "Escape") (e.target as HTMLInputElement).blur();
        }}
        spellCheck={false}
        maxLength={7}
        placeholder="RRGGBB"
        aria-label={`Custom hex color for this map (currently ${color})`}
        data-testid="hex-color-input"
        className={cn(
          "h-4 w-16 rounded border bg-background px-1 font-mono text-[9px] leading-none outline-none transition-colors placeholder:text-muted-foreground/50",
          valid ? "border-input focus-visible:border-ring" : draft.trim() ? "border-destructive/60" : "",
        )}
      />
      <span className="truncate text-[8px] leading-tight text-muted-foreground">
        {valid ? "live" : draft.trim() ? "invalid hex" : "type a hex color"}
      </span>
    </span>
  );
}

/** Fine-grained progress for the loading veil — distinguishes "compiling
 * the ~2 MB viewer" (slow on first open, expected) from "downloading the
 * map" so users never stare at an unexplained spinner. */
type LoadStage = "viewer" | "plugin" | "download" | "scene";
const STAGE_LABEL: Record<LoadStage, string> = {
  viewer: "Compiling Mol* viewer modules…",
  plugin: "Starting Mol* viewer…",
  download: "Downloading map…",
  scene: "Building isosurface…",
};
/** after this many ms of loading, show the first-open explanation */
const SLOW_HINT_MS = 8_000;

const STAGE_ORDER: LoadStage[] = ["viewer", "plugin", "download", "scene"];
/** true when stage `a` completed before the current stage `b` */
function sorder(a: LoadStage, b: LoadStage): boolean {
  return STAGE_ORDER.indexOf(a) < STAGE_ORDER.indexOf(b);
}

/* Mol* typings are awkward to thread through dynamic imports — keep the
 * plugin handle loosely typed and dispose defensively. */
type MolPlugin = any;

const PRESETS = [1, 2, 3, 5];
const SIGMA_MIN = 0.5;
const SIGMA_MAX = 10;

/* t1145 — the camera-fit door. The init fit read the scene ONCE, 300 ms
 * after the commit; the isosurface geometry bakes async, so in a small
 * strip viewport the first read can legitimately be radius 0 (nothing
 * visible YET) — and the old code then fell to Camera.Reset, whose
 * default pose has no opinion about the scene's actual extent. The map
 * + sheet stayed invisible behind the CONTOUR overlay and never spoke
 * again (the t1144 verdict: "the camera radius collapsed to 0"). The
 * door now has PATIENCE (bounded retries on a short beat — the bake
 * lands while we wait), a FALLBACK CHAIN (the visible sphere → the
 * whole-scene sphere, which the map DATA fills even before the surface
 * bakes → Reset last), and a FACE (the Fit button + the V key, so the
 * user can re-ask at any time instead of living with a collapsed frame).
 * The decision core (sceneFitChoice) lives in lib/camera-fit.ts — the
 * unit runs the brain for real; only the mol*-touching hands stay here. */

/** frame the camera on the scene: patience first, then the fallback
 *  chain. Returns WHERE the camera landed ("visible" = the visible
 *  sphere, "whole" = the whole-scene sphere, "reset" = the stock pose,
 *  "gone" = the plugin left mid-fit). Cosmetic by contract — every
 *  failure path stays silent; a lost fit must never become a toast. */
async function fitSceneCamera(
  plugin: MolPlugin,
  opts: { beats?: number; beatMs?: number; disposed?: () => boolean } = {},
): Promise<"visible" | "whole" | "reset" | "gone"> {
  const c3d = plugin?.canvas3d;
  if (!c3d) return "gone";
  const beats = Math.max(1, opts.beats ?? 1);
  const beatMs = Math.max(0, opts.beatMs ?? 200);
  const { PluginCommands } = await import("molstar/lib/mol-plugin/commands");
  const frame = (
    sphere: { center: number[]; radius: number } | null | undefined,
  ): boolean => {
    if (!sphere) return false;
    const c = sphere.center;
    if (!Array.isArray(c) || c.length < 3 || !c.every((n) => Number.isFinite(n))) return false;
    return sceneFitChoice(sphere.radius, null) === "visible";
  };
  const focus = async (sphere: { center: number[]; radius: number }, which: "visible" | "whole") => {
    // frame slightly tighter than the full bounding sphere so the density
    // fills more of the viewport (the t906-era ×0.7, floor 1 — never zero)
    const snapshot = c3d.camera.getFocus(sphere.center, Math.max(sphere.radius * 0.7, 1));
    await PluginCommands.Camera.SetSnapshot(plugin, { snapshot });
    return which;
  };
  for (let i = 0; i < beats; i++) {
    if (opts.disposed?.()) return "gone";
    const visible = c3d.scene?.boundingSphereVisible;
    if (frame(visible)) return await focus(visible, "visible");
    // the whole-scene sphere does not need the surface to have baked —
    // the parsed volume's data box fills it. Only worth ONE visit: it
    // cannot grow between beats, so no patience is spent on it.
    const whole = c3d.scene?.boundingSphere;
    if (whole && frame(whole)) return await focus(whole, "whole");
    if (i < beats - 1) await new Promise((r) => setTimeout(r, beatMs));
  }
  await PluginCommands.Camera.Reset(plugin, {});
  return "reset";
}

/** overlay surface colors, in assignment order (distinct from the main
 *  map's orange and from each other; readable on both themes). The
 *  SWATCH palette adds three more for manual overrides in the Layers
 *  panel — auto-assignment still cycles the first five. */
const OVERLAY_COLORS = ["#22d3ee", "#a78bfa", "#34d399", "#f472b6", "#facc15"];
const SWATCH_COLORS = [...OVERLAY_COLORS, "#60a5fa", "#e879f9", "#a3e635"];
/** default surface opacity for overlays — the main map stays in front */
const OVERLAY_ALPHA = 0.55;

/** t210: lane packing — when bands multiply, every door stays pressable.
 *  The strip's bracket rows (t203's locals, t208's pairs) assumed the
 *  sandbox's one-pair world; a second map betraying in the SAME quarter
 *  would paint directly over the first bracket, and a covered bracket is
 *  a door that cannot be pressed — a lying door. Greedy first-fit
 *  packing: each band rides the FIRST lane whose latest end <= its from
 *  (touching bands share a lane — 0.25's end and 0.50's start are not an
 *  overlap), a genuine collision earns the next lane up. Because every
 *  band is a quarter of the shared fraction scale, at most four lanes
 *  ever exist and the stack always fits the strip. Returns the lane
 *  index per input band, in input order (callers sort by from first —
 *  first-fit on a from-sorted list is the classic minimal-lane greedy). */
const packLanes = (bands: Array<{ from: number; to: number }>): number[] => {
  const laneEnds: number[] = [];
  return bands.map(({ from, to }) => {
    let lane = laneEnds.findIndex((end) => end <= from + 1e-9);
    if (lane < 0) {
      lane = laneEnds.length;
      laneEnds.push(to);
    } else {
      laneEnds[lane] = Math.max(laneEnds[lane], to);
    }
    return lane;
  });
};

/** one comparison volume layered over the main map */
interface OverlayEntry {
  path: string;
  name: string;
  color: string;
  /** current surface opacity (0.15–1) */
  alpha: number;
  /** σ offset from the shared contour slider — nudges THIS map only
   *  (class maps have different stats; the shared slider alone is tight) */
  sigmaOffset: number;
}
/** an .mrc candidate from the job's outputs, offered in the Layers panel */
interface MapChoice {
  path: string;
  name: string;
  label?: string;
  size: number;
}

/** which 4 wireframe edges lie on each axis' movable clip face. pt indices
 *  follow the corner ordering in drawClipGuide (0-3 = −Z ring, 4-7 = +Z
 *  ring); the face sits at hi[i] when keeping [0,fd], at lo[i] when
 *  inverted. Indexed [axis][invert] → edge list. */
const FACE_EDGES: [number, number][][][] = [
  // X: hi face 1-2-6-5 · lo face 0-3-7-4
  [[[1, 2], [2, 6], [6, 5], [5, 1]], [[0, 3], [3, 7], [7, 4], [4, 0]]],
  // Y: hi face 2-3-7-6 · lo face 0-1-5-4
  [[[2, 3], [3, 7], [7, 6], [6, 2]], [[0, 1], [1, 5], [5, 4], [4, 0]]],
  // Z: hi face 4-5-6-7 · lo face 0-1-2-3
  [[[4, 5], [5, 6], [6, 7], [7, 4]], [[0, 1], [1, 2], [2, 3], [3, 0]]],
];

/* ------------------------------------------------------------------ */
/* Profile CSV export (t191) — the instrument's numbers can leave      */
/* ------------------------------------------------------------------ */

const PROFILE_CSV_HEADER = "axis,bin_index,plane_fraction,mean_density";

/**
 * ONE builder for BOTH export paths (clipboard + download) and the
 * data-csv observation attribute — the landscape leaves through a single
 * door, so the exported bytes are never a second derivation (t188's
 * contract ported to the instrument). Values are controlled (axis enum,
 * integers, fixed-point fractions, finite floats): no cell can ever need
 * RFC 4180 quoting, so rows are plain joins. The CSV is a function of
 * the LANDSCAPE, not the playhead — scrubbing never retires it.
 */
const buildProfileCsv = (bins: number[], axis: string): string =>
  [
    PROFILE_CSV_HEADER,
    ...bins.map((v, i, arr) =>
      [axis, i, (i / Math.max(1, arr.length - 1)).toFixed(4), v].join(",")
    ),
  ].join("\n");

const profileCsvFilename = (axis: string): string =>
  `map-profile-${axis}-${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.csv`;

/* ------------------------------------------------------------------ */
/* The oblique 3D cut (t661) — grid math → Mol*'s clip-plane language  */
/* ------------------------------------------------------------------ */

const OBLIQUE_DEG = Math.PI / 180;
const CLIP_PLANE_IDENTITY_16 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as number[];

/** the volume geometry buildObliqueClipPlane needs — the same shape
 *  clipBox() reports for the loaded volume (origin/extents/dims) */
export interface ObliqueClipGeometry {
  origin: [number, number, number];
  extents: [number, number, number];
  dims: number[];
}

/**
 * ONE builder for the oblique cut plane in Mol*'s pixel-clip language —
 * the same plane family the 2D oblique tile samples (readMrcObliqueSlice /
 * obliqueFrame: normal from (θ,φ), support over the 8 grid corners (the
 * t907 shared walk — obliqueSupportVox, bit-identical to the server's),
 * anchor = center + frac·support·n with the depth arithmetic the lib
 * owns). Grid == cartesian is the documented isotropic
 * law (t556); the anchor converts through the grid-to-cartesian origin and
 * per-axis voxel sizes so non-cubic boxes still land the plane where the
 * tile cuts it.
 *
 * Mol* planes take their normal from rotating the default +Y by axis-angle
 * (the same recipe the t253 PLANE_ROTATION table drives for the axes), so
 * the rotation here is exactly +Y swung onto n: axis = ŷ×n normalized
 * (degenerate at ±ŷ → the canonical fallbacks, identity and x̂·180°).
 *
 * invert=false keeps the −n half-space — the side the ⌖ camera rides, so
 * the face-on view looks AT the cut. Returns null when the geometry is
 * unusable: an honest no-cut beats a guessed plane.
 */
export function buildObliqueClipPlane(
  ob: { theta: number; phi: number; offset: number },
  invert: boolean,
  geo: ObliqueClipGeometry
):
  | {
      type: "plane";
      invert: boolean;
      position: [number, number, number];
      rotation: { axis: [number, number, number]; angle: number };
      scale: [number, number, number];
      transform: number[];
    }
  | null {
  const dims = geo.dims;
  if (!Array.isArray(dims) || dims.length !== 3 || dims.some((d) => !(d >= 1))) return null;
  const t = Math.min(180, Math.max(0, ob.theta)) * OBLIQUE_DEG;
  const p = Math.min(360, Math.max(0, ob.phi)) * OBLIQUE_DEG;
  const n: [number, number, number] = [
    Math.sin(t) * Math.cos(p),
    Math.sin(t) * Math.sin(p),
    Math.cos(t),
  ];
  const c: [number, number, number] = [(dims[0] - 1) / 2, (dims[1] - 1) / 2, (dims[2] - 1) / 2];
  // support along the normal — the t907 shared walk (obliqueSupportVox,
  // bit-identical to the server's historic inline; the depth arithmetic
  // rides the same lib, so the plane and the voices obey ONE number)
  const supportN = obliqueSupportVox(dims, ob.theta, ob.phi);
  if (supportN === null) return null;
  const depth = obliqueDepthVox(ob.offset, supportN);
  const anchorVox: [number, number, number] = [
    c[0] + depth * n[0],
    c[1] + depth * n[1],
    c[2] + depth * n[2],
  ];
  const pos: [number, number, number] = [
    geo.origin[0] + anchorVox[0] * (geo.extents[0] / dims[0]),
    geo.origin[1] + anchorVox[1] * (geo.extents[1] / dims[1]),
    geo.origin[2] + anchorVox[2] * (geo.extents[2] / dims[2]),
  ];
  // +Y → n: axis = ŷ×n (unit), angle = acos(n·ŷ); poles get the honest
  // canonical forms instead of a zero-axis NaN
  const cosA = Math.min(1, Math.max(-1, n[1]));
  let axis: [number, number, number];
  if (cosA > 1 - 1e-6) axis = [0, 1, 0];
  else if (cosA < -1 + 1e-6) axis = [1, 0, 0];
  else {
    const len = Math.hypot(n[2], n[0]);
    axis = [n[2] / len, 0, -n[0] / len];
  }
  return {
    type: "plane",
    invert,
    position: pos,
    rotation: { axis, angle: (Math.acos(cosA) / OBLIQUE_DEG) },
    scale: [1, 1, 1],
    transform: CLIP_PLANE_IDENTITY_16,
  };
}

/** The cut's face (t1129) — the oblique plane as a DENSITY IMAGE, not just
 *  a cutter: Mol*'s slice representation takes an arbitrary plane (mode
 *  'plane', point + normal in the mesh's cartesian space), so the cut can
 *  wear the data it crosses — the face the surface opens to reveal. The
 *  point IS the cut's anchor (the same center + depth·n arithmetic, now
 *  minted through the lib's obliqueAnchorVox so a cut and its face obey
 *  ONE number), converted through the clip builder's own origin +
 *  vox·(extents/dims) walk; the normal is the cut's own voxel normal
 *  (obliqueNormal — the t556 isotropic law the clip builder speaks).
 *  `invert` is deliberately ABSENT: the flip chooses which HALF-SPACE the
 *  surface keeps, but the boundary plane itself does not move — the face
 *  is identical from both sides. Returns null when the geometry is
 *  unusable — the honest no-face beats a guessed sheet. Pure. */
export function buildObliqueSheetPlane(
  ob: { theta: number; phi: number; offset: number },
  geo: ObliqueClipGeometry
): { point: [number, number, number]; normal: [number, number, number] } | null {
  const dims = geo.dims;
  if (!Array.isArray(dims) || dims.length !== 3 || dims.some((d) => !(d >= 1))) return null;
  const anchorVox = obliqueAnchorVox(ob, dims);
  if (!anchorVox) return null;
  const point: [number, number, number] = [
    geo.origin[0] + anchorVox[0] * (geo.extents[0] / dims[0]),
    geo.origin[1] + anchorVox[1] * (geo.extents[1] / dims[1]),
    geo.origin[2] + anchorVox[2] * (geo.extents[2] / dims[2]),
  ];
  return { point, normal: obliqueNormal(ob.theta, ob.phi) };
}

/** The cut's 3D guide (t662) — WHERE the oblique plane crosses the volume.
 *  A pixel-clip plane has no pixels of its own, so the surface opening along
 *  it gives the eye no anchor; the guide computes the plane's trace polygon
 *  against the volume's world-space box (the same [0, dims] box the clip
 *  wireframe walks) plus a kept-side tick from the anchor — the direction
 *  the flip promises survives (−N unless inverted, the mirror of the cut's
 *  "invert=false keeps −n" contract).
 *
 *  The anchor IS the cut's anchor (buildObliqueClipPlane's position,
 *  verbatim) so the guide can never drift from what the surface obeys. The
 *  world normal comes from the voxel-space normal through the grid's basis
 *  columns (Vᵀ·N = n — the plane equation transforms covariantly), which on
 *  the documented isotropic law (t556) reduces to the cut's own direction
 *  and keeps anisotropic or rotated grids honest too. Returns null when the
 *  geometry is unusable (mirrors the clip builder's honest no-cut). */
export interface ObliqueGuideGeometry {
  /** plane ∩ box trace, wound consistently around N; fewer than 3 points
   *  when the plane only grazes the box (the tick still draws) */
  polygon: [number, number, number][];
  /** the cut's own anchor (world) — the tick grows from here */
  anchor: [number, number, number];
  /** unit direction the KEPT half-space faces (−N unless flipped) */
  keptDir: [number, number, number];
  /** support of the box along the normal from the anchor (world units) —
   *  the tick's scale reference */
  support: number;
}

export function buildObliqueGuidePlane(
  ob: { theta: number; phi: number; offset: number },
  invert: boolean,
  geo: ObliqueClipGeometry,
  cols: [[number, number, number], [number, number, number], [number, number, number]]
): ObliqueGuideGeometry | null {
  const clip = buildObliqueClipPlane(ob, invert, geo);
  if (!clip) return null;
  const anchor = clip.position;
  const dims = geo.dims;
  // the voxel-space normal — the same recipe the clip builder swings +Y by
  const t = Math.min(180, Math.max(0, ob.theta)) * OBLIQUE_DEG;
  const p = Math.min(360, Math.max(0, ob.phi)) * OBLIQUE_DEG;
  const n: [number, number, number] = [
    Math.sin(t) * Math.cos(p),
    Math.sin(t) * Math.sin(p),
    Math.cos(t),
  ];
  // Vᵀ·N = n (row i: cols[i]·N = n[i]) via Cramer's rule with column
  // replacement; a degenerate basis (zero or parallel columns) is a broken
  // volume, not a guessable plane
  const M = [
    [cols[0][0], cols[0][1], cols[0][2]],
    [cols[1][0], cols[1][1], cols[1][2]],
    [cols[2][0], cols[2][1], cols[2][2]],
  ];
  const det3 = (a: number[]): number =>
    a[0] * (a[4] * a[8] - a[5] * a[7]) -
    a[1] * (a[3] * a[8] - a[5] * a[6]) +
    a[2] * (a[3] * a[7] - a[4] * a[6]);
  const flat = [M[0][0], M[0][1], M[0][2], M[1][0], M[1][1], M[1][2], M[2][0], M[2][1], M[2][2]];
  const det = det3(flat);
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return null;
  const replaced = (k: number): number[] =>
    flat.map((v, idx) => (idx % 3 === k ? n[idx % 3] : v));
  let N: [number, number, number] = [
    det3(replaced(0)) / det,
    det3(replaced(1)) / det,
    det3(replaced(2)) / det,
  ];
  const nLen = Math.hypot(N[0], N[1], N[2]);
  if (!Number.isFinite(nLen) || nLen < 1e-12) return null;
  N = [N[0] / nLen, N[1] / nLen, N[2] / nLen];

  // the volume's world box — the full [0, dims] walk (extents = |col|·dims,
  // the same convention the clip wireframe's corners use)
  const corner = (a: number, b: number, c: number): [number, number, number] => [
    geo.origin[0] + a * cols[0][0] + b * cols[1][0] + c * cols[2][0],
    geo.origin[1] + a * cols[0][1] + b * cols[1][1] + c * cols[2][1],
    geo.origin[2] + a * cols[0][2] + b * cols[1][2] + c * cols[2][2],
  ];
  const corners = [
    corner(0, 0, 0), corner(dims[0], 0, 0),
    corner(dims[0], dims[1], 0), corner(0, dims[1], 0),
    corner(0, 0, dims[2]), corner(dims[0], 0, dims[2]),
    corner(dims[0], dims[1], dims[2]), corner(0, dims[1], dims[2]),
  ];
  const edges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const side = (q: [number, number, number]): number =>
    N[0] * (q[0] - anchor[0]) + N[1] * (q[1] - anchor[1]) + N[2] * (q[2] - anchor[2]);
  // plane ∩ box: every edge that straddles the plane yields one crossing;
  // corners exactly ON the plane join too (deduped below)
  const dedupeTol2 = 1e-8 * (geo.extents[0] ** 2 + geo.extents[1] ** 2 + geo.extents[2] ** 2);
  const pts: [number, number, number][] = [];
  const push = (q: [number, number, number]) => {
    if (!pts.some((r) => (r[0] - q[0]) ** 2 + (r[1] - q[1]) ** 2 + (r[2] - q[2]) ** 2 < dedupeTol2))
      pts.push(q);
  };
  for (const [a, b] of edges) {
    const da = side(corners[a]);
    const db = side(corners[b]);
    if (da === 0) push(corners[a]);
    if (db === 0 && b !== a) push(corners[b]);
    if (da * db < 0) {
      const f = da / (da - db);
      push([
        corners[a][0] + f * (corners[b][0] - corners[a][0]),
        corners[a][1] + f * (corners[b][1] - corners[a][1]),
        corners[a][2] + f * (corners[b][2] - corners[a][2]),
      ]);
    }
  }
  // wind the crossings consistently around the normal — in-plane basis from
  // the farthest crossing, angles ascending → CCW as seen from +N
  if (pts.length >= 3) {
    const c: [number, number, number] = [0, 0, 0];
    for (const q of pts) {
      c[0] += q[0] / pts.length;
      c[1] += q[1] / pts.length;
      c[2] += q[2] / pts.length;
    }
    let far = pts[0];
    let farD2 = -1;
    for (const q of pts) {
      const d2 = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2;
      if (d2 > farD2) {
        farD2 = d2;
        far = q;
      }
    }
    let u: [number, number, number] = [
      far[0] - c[0] - ((far[0] - c[0]) * N[0] + (far[1] - c[1]) * N[1] + (far[2] - c[2]) * N[2]) * N[0],
      far[1] - c[1] - ((far[0] - c[0]) * N[0] + (far[1] - c[1]) * N[1] + (far[2] - c[2]) * N[2]) * N[1],
      far[2] - c[2] - ((far[0] - c[0]) * N[0] + (far[1] - c[1]) * N[1] + (far[2] - c[2]) * N[2]) * N[2],
    ];
    const uLen = Math.hypot(u[0], u[1], u[2]);
    if (uLen < 1e-9) return { polygon: [], anchor, keptDir: invert ? N : [-N[0], -N[1], -N[2]], support: 0 };
    u[0] /= uLen;
    u[1] /= uLen;
    u[2] /= uLen;
    const v: [number, number, number] = [
      N[1] * u[2] - N[2] * u[1],
      N[2] * u[0] - N[0] * u[2],
      N[0] * u[1] - N[1] * u[0],
    ];
    const angle = (q: [number, number, number]): number => {
      const r0 = q[0] - c[0];
      const r1 = q[1] - c[1];
      const r2 = q[2] - c[2];
      return Math.atan2(r0 * v[0] + r1 * v[1] + r2 * v[2], r0 * u[0] + r1 * u[1] + r2 * u[2]);
    };
    pts.sort((qa, qb) => angle(qa) - angle(qb));
  }
  let support = 0;
  for (const q of corners) support = Math.max(support, Math.abs(side(q)));
  return {
    polygon: pts,
    anchor,
    keptDir: invert ? N : [-N[0], -N[1], -N[2]],
    support,
  };
}

/* -------- the sheet's state kit (t1130): transform + mesh wrapper ------- */
/* The face's GEOMETRY words (densityWindow, buildObliqueSheetMesh and their
   types) live in the lib — voxel-voice.ts, the t1122 patchBoxRect precedent:
   geometry the family shares lives where node can ride it. This block keeps
   only the mol*-wrapping half: the kit, the transform, the state nodes. */

/** The mol* runtime pieces the sheet's state nodes need — resolved ONCE,
 *  lazily (the embed's dynamic-import doctrine: heavy mol* modules stay
 *  out of the dialog's first chunk). All are CPU-side modules; nothing
 *  here touches WebGL until the representation renders. */
interface SheetKit {
  PluginStateTransform: any;
  SO: any;
  StateTransformer: any;
  Task: any;
  PD: any;
  Vec3: any;
  MeshBuilder: any;
  Mesh: any;
  Shape: any;
  ShapeGroup: any;
}
let sheetKitCache: SheetKit | null = null;
async function ensureSheetKit(): Promise<SheetKit> {
  if (sheetKitCache) return sheetKitCache;
  const [objects, state, task, pd, la, mb, mesh, shape] = await Promise.all([
    import("molstar/lib/mol-plugin-state/objects"),
    import("molstar/lib/mol-state"),
    import("molstar/lib/mol-task"),
    import("molstar/lib/mol-util/param-definition"),
    import("molstar/lib/mol-math/linear-algebra"),
    import("molstar/lib/mol-geo/geometry/mesh/mesh-builder"),
    import("molstar/lib/mol-geo/geometry/mesh/mesh"),
    import("molstar/lib/mol-model/shape"),
  ]);
  sheetKitCache = {
    PluginStateTransform: objects.PluginStateTransform,
    SO: objects.PluginStateObject,
    StateTransformer: state.StateTransformer,
    Task: task.Task,
    PD: pd.ParamDefinition,
    Vec3: la.Vec3,
    MeshBuilder: mb.MeshBuilder,
    Mesh: mesh.Mesh,
    Shape: shape.Shape,
    // t1134 — the hover's address word: ShapeGroup.Loci(shape, groups) is
    // how a band's gray mosaic is NAMED to the highlight manager (the
    // group-loci kind — the same address the canvas's own picking speaks)
    ShapeGroup: shape.ShapeGroup,
  };
  return sheetKitCache;
}

/** Wrap the mesh arrays into a mol* Shape (one GROUP per gray band — the
 *  shape-group color theme reads Shape.getColor, so the bands ARE the
 *  colors; no theme wiring). Pure CPU. Exported for the unit. */
export function sheetArraysToShape(kit: SheetKit, arrays: SheetMeshArrays): unknown {
  const { MeshBuilder, Mesh, Shape, Vec3 } = kit;
  // t1130 — the namespace's own verbs: createState (not `create` — the live
  // ride's cell confessed "MeshBuilder.create is not a function", the node
  // probe named the real verbs) + getMesh to finalize.
  const state = MeshBuilder.createState(arrays.indices.length, Math.max(256, arrays.positions.length / 3));
  const triCount = arrays.indices.length / 3;
  let group = -1;
  for (let t = 0; t < triCount; t++) {
    const b = arrays.bandOfTri[t];
    if (b !== group) {
      group = b;
      state.currentGroup = b; // the builder's own group voice
    }
    const o0 = arrays.indices[t * 3] * 3;
    const o1 = arrays.indices[t * 3 + 1] * 3;
    const o2 = arrays.indices[t * 3 + 2] * 3;
    const a = Vec3.create(arrays.positions[o0], arrays.positions[o0 + 1], arrays.positions[o0 + 2]);
    const c = Vec3.create(arrays.positions[o1], arrays.positions[o1 + 1], arrays.positions[o1 + 2]);
    const d = Vec3.create(arrays.positions[o2], arrays.positions[o2 + 1], arrays.positions[o2 + 2]);
    MeshBuilder.addTriangle(state, a, c, d);
  }
  const mesh = MeshBuilder.getMesh(state);
  return Shape.create(
    "oblique-density-sheet",
    arrays,
    mesh,
    (g: number, _i: number) => Color(arrays.bandColors[Math.min(g, arrays.bandColors.length - 1)]),
    () => 1,
    (g: number, _i: number) => arrays.bandLabels[Math.min(g, arrays.bandLabels.length - 1)] ?? "sheet"
  );
}

/** The sheet's state transform: SO.Root → SO.Shape.Provider with the mesh
 *  geometry riding IN THE PARAMS (PD.Value — the params ARE the geometry,
 *  BoxShape3D's own pattern: no globals, no slot, no hidden state). A rev
 *  bump drives the update; Recreate re-applies from the new params (the
 *  repr child is torn down and reborn in the same transaction — one frame,
 *  sanctioned semantics). Registered nowhere else: the embed applies it
 *  programmatically and persists no state snapshots. */
let sheetTransformCache: any = null;
function ensureSheetTransform(kit: SheetKit): any {
  if (sheetTransformCache) return sheetTransformCache;
  const { PluginStateTransform, Task, PD } = kit;
  sheetTransformCache = PluginStateTransform.BuiltIn({
    name: "cryoflow-oblique-density-sheet",
    display: { name: "Oblique density sheet", description: OBLIQUE_SHEET_ANNOTATION },
    from: kit.SO.Root,
    to: kit.SO.Shape.Provider,
    params: {
      geometry: (PD.Value as any)(null),
      rev: PD.Numeric(0),
    },
  })({
    canAutoUpdate: () => true,
    apply({ params }: any) {
      return Task.create("Oblique density sheet", async () => {
        if (!params?.geometry) throw new Error("no sheet geometry");
        const shape = sheetArraysToShape(kit, params.geometry);
        const provider = {
          label: "Oblique density sheet",
          data: shape,
          params: kit.Mesh.Utils.Params,
          getShape: async () => shape,
          geometryUtils: kit.Mesh.Utils,
        };
        return new kit.SO.Shape.Provider(provider, {
          label: "Oblique density sheet",
          description: OBLIQUE_SHEET_ANNOTATION,
        });
      });
    },
    update({ oldParams, newParams }: any) {
      if (!newParams?.geometry) return kit.StateTransformer.UpdateResult.Null;
      if (newParams.rev === oldParams?.rev) return kit.StateTransformer.UpdateResult.Unchanged;
      return kit.StateTransformer.UpdateResult.Recreate;
    },
  });
  return sheetTransformCache;
}

/** The viewport is a guest: it follows the room's theme. The Mol* canvas
 *  paints ITSELF — no computed-style audit can ever see its background, and
 *  the stock background is a near-white rectangle: a wound on a dark dialog.
 *  Contract: in dark mode the viewport paints the app's OWN background (read
 *  live from the computed style, so it shares the dialog's exact token);
 *  in light mode it gets back the native default captured before we ever
 *  touched it — light mode was never broken, so the fix stays out of its
 *  way. Returns null when the computed style is unreadable (SSR-ish edges)
 *  and the caller skips the write rather than guessing a color. */
function appViewportBg(): Color | null {
  const css = getComputedStyle(document.body).backgroundColor;
  if (!css || css === "none" || css === "transparent") return null;
  // Tailwind 4 tokens compute to lab()/oklch() — NOT rgb() — so a regex on
  // the computed string convicts nothing (found live: "lab(5.6 -1.2 -4.3)").
  // A 1×1 canvas is the one resolver that speaks every CSS color grammar
  // and answers in sRGB bytes; Mol*'s Color wants exactly those bytes.
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return Color.fromRgb(d[0], d[1], d[2]);
  } catch {
    return null; // unreadable room — skip the write rather than guess
  }
}

export default function MolStarEmbed({ jobId, path, name, initialClipBox }: MolStarEmbedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Mol*'s stock canvas background, captured before our theme work ever
  // touches it — light mode toggles get exactly this back (the dark fix
  // must not silently redefine what light mode looks like)
  const nativeCanvasBgRef = useRef<Color | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<LoadStage>("viewer");
  const [slow, setSlow] = useState(false);

  // escalate the loading veil with an explanation when the first open
  // drags on (molstar compile can legitimately take ~a minute on slow disks)
  useEffect(() => {
    if (phase !== "loading") return;
    const t = setTimeout(() => setSlow(true), SLOW_HINT_MS);
    return () => clearTimeout(t);
  }, [phase]);

  // contour state (σ units, always ≥ 0; `sign` picks the density side —
  // inverted maps like RELION class-average-style volumes store the signal
  // as NEGATIVE density, so the isosurface needs mean − σ·level)
  const [sigma, setSigma] = useState(2);
  const [sign, setSign] = useState<1 | -1>(1);
  const [stats, setStats] = useState<GridStats | null>(null);
  // t906 — the grid's dims, mirrored for the render side: the slice
  // voices speak the voxel address only when the grid is known. The ref
  // rides beside the state (the capture-time annotation builders read the
  // ref — closure-safe), the state re-renders the voices.
  const [gridDims, setGridDims] = useState<[number, number, number] | null>(null);
  const gridDimsRef = useRef<[number, number, number] | null>(null);
  const [invertedNote, setInvertedNote] = useState(false);

  // ---- overlay maps (compare) -----------------------------------------
  // Extra volumes from the SAME job layered over the main map — half-maps
  // against the full map, sharpened vs masked, class 1 vs class 2. Each
  // overlay is its own RawData→ParseCcp4→VolumeFromCcp4→repr subtree that
  // FOLLOWS the main contour σ slider (relative σ per map: identical stats
  // for half-maps means identical absolute thresholds; class maps scale
  // sensibly per map). Handles live in a ref, UI state in `overlays`.
  const [overlays, setOverlays] = useState<OverlayEntry[]>([]);

  // Escape-peel: these popovers float on the fullscreen viewer dialog, which
  // itself floats on the job inspector modal — every Radix root carries its
  // own dismissable-layer stack, so each layer must consume Escape and close
  // ITSELF (see onEscapeClose in ui/dialog.tsx). Controlled open state is
  // what makes that possible for a Popover.
  const [layersOpen, setLayersOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [turntableOpen, setTurntableOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [mapChoices, setMapChoices] = useState<MapChoice[] | null>(null);
  const [choicesLoading, setChoicesLoading] = useState(false);
  const [overlayBusy, setOverlayBusy] = useState<string | null>(null);
  /** overlay row whose color swatches are expanded (path, or null) */
  const [colorPickerFor, setColorPickerFor] = useState<string | null>(null);
  const overlayReprsRef = useRef<Map<string, { data: any; vol: any; repr: any }>>(new Map());
  const overlaySeqRef = useRef(0);
  /** per-overlay σ offset (sync source for commitContour — UI state lags) */
  const overlayOffsetsRef = useRef<Map<string, number>>(new Map());

  // mol* handles — refs so the control bar can act on a live plugin
  const pluginRef = useRef<MolPlugin>(null);
  const reprRef = useRef<any>(null);
  const volRef = useRef<any>(null);
  const sliceRef = useRef<any>(null);
  const VolumeReprRef = useRef<any>(null);
  // t1130 — the mesh face's representation (SO.Shape.Provider → 3D repr):
  // resolved in the same boot bundle as VolumeRepresentation3D (the same
  // molstar transforms module exports both)
  const ShapeRepresentation3DRef = useRef<any>(null);
  const IsoValueRef = useRef<any>(null);
  const GridRef = useRef<any>(null);

  useEffect(() => {
    let disposed = false;
    let plugin: MolPlugin = null;
    /** t867 — the late chrome sweeps' timer handles, cleared on dispose. */
    const labelTimers: ReturnType<typeof setTimeout>[] = [];

    const disposePlugin = () => {
      try {
        plugin?.dispose?.();
      } catch {
        /* best-effort cleanup */
      }
      plugin = null;
      pluginRef.current = null;
      reprRef.current = null;
      volRef.current = null;
      sliceRef.current = null;
      overlayReprsRef.current.clear();
      if (containerRef.current) containerRef.current.innerHTML = "";
    };

    const init = async () => {
      try {
        const [{ createPluginUI }, { renderReact18 }, { DefaultPluginUISpec }, { PluginBehaviors }] = await Promise.all([
          import("molstar/lib/mol-plugin-ui"),
          import("molstar/lib/mol-plugin-ui/react18"),
          import("molstar/lib/mol-plugin-ui/spec"),
          import("molstar/lib/mol-plugin/behavior"),
        ]);
        setStage("plugin");

        const target = containerRef.current;
        if (!target || disposed) return;

        plugin = await createPluginUI({
          target,
          render: renderReact18,
          spec: {
            ...DefaultPluginUISpec(),
            // t908 — the GL era flag (see the import's comment): the viewer
            // runs on software GL by its own named decision, never by
            // Chrome's refusal. The config rides the spec ([item, value]
            // pairs — PluginConfigManager's own shape).
            config: [[PluginConfig.General.AllowMajorPerformanceCaveat, true]],
            // The structure-behaviors amputation. Every pointer move
            // across the canvas funnels into Loci.normalize / Loci.isEmpty
            // / BoundaryHelper.setFromLoci — and in the PRODUCTION bundle
            // those read `StructureElement.Loci.is` off a PARTIAL module
            // namespace (undefined in the compiled chunk), so every pick
            // threw `TypeError: ... (reading 'is')` into the console
            // (recon: scripts/diag-t201-console.mjs — open+settle 0
            // errors, one pointer sweep across the canvas 11, a click +2;
            // guarding normalize alone only pushed the throw downstream
            // to isEmpty and setFromLoci — the same disease in more
            // copies; whack-a-mole is not a fix). Mol*'s own source is
            // fine; the disease lives in the bundler's module graph,
            // where we don't operate. But the throwing pipeline belongs
            // to BEHAVIORS that only ever served ATOMIC structure
            // inspection — hover highlight, click select, residue focus,
            // hover labels, structure custom props — and this viewer
            // shows VOLUME MAPS: no atoms to highlight, no residues to
            // focus, no labels to show. So the fix is configuration, not
            // surgery: the spec keeps only the behaviors a volume map can
            // use (camera controls, the axis helper, state snapshots) and
            // the throwing observers are simply never registered.
            behaviors: DefaultPluginUISpec().behaviors.filter((b) => {
              const kept = [
                PluginBehaviors.Camera.CameraAxisHelper,
                PluginBehaviors.Camera.CameraControls,
                PluginBehaviors.State.SnapshotControls,
              ];
              // Mol*'s .d.ts types the spec's behaviors as plain `Behavior`,
              // but every entry the runtime hands us is a PluginBehavior
              // carrying its concrete class in `.behavior` (t201's kept-list
              // filter depends on it) — the cast documents the gap, changes
              // nothing at runtime
              return kept.includes((b as unknown as { behavior: (typeof kept)[number] }).behavior);
            }),
            layout: { initial: { isExpanded: false, showControls: false } },
          },
        });
        console.debug("[molstar] plugin created");
        if (disposed) {
          disposePlugin();
          return;
        }
        pluginRef.current = plugin;
        // stash Mol*'s own canvas background BEFORE our theme work ever
        // touches it — light mode gets it back verbatim on toggle; then
        // follow the room we opened in (a viewer opened in the dark must
        // not flash its stock white rectangle first)
        try {
          nativeCanvasBgRef.current =
            plugin.canvas3d?.props?.renderer?.backgroundColor ?? null;
        } catch {
          nativeCanvasBgRef.current = null; // props peek is cosmetic
        }
        if (document.documentElement.classList.contains("dark")) {
          const bg = appViewportBg();
          if (bg) plugin.canvas3d?.setProps({ renderer: { backgroundColor: bg } });
        }
        // QA affordance: let browser tooling poke the live plugin (read the
        // volume grid transform when verifying clip/slice plane math).
        (window as unknown as { __molstar?: unknown }).__molstar = plugin;

        // t1144 — the MARK provider. The t201 amputation kept the viewer's
        // behaviors to the camera/axis/snapshot set; `representation-highlight-loci`
        // (the ONLY stock behavior that registers a mark provider — the bridge
        // from lociHighlights.highlight to canvas3d.mark) went out with the
        // throwing structure observers, so every highlight the legend-hover
        // applier ever requested landed on an EMPTY provider list:
        // lm.highlight ran, nothing ever marked, zero pixels — the highlight
        // was born dead on this viewer. This provider is the bridge,
        // registered HERE (after the plugin exists — the race-free home) and
        // scoped to THIS applier's marks: it fires on legend-hover highlights,
        // never on pointer moves (no hover observer is resurrected — the t201
        // disease does not return). The provider list dies with the plugin's
        // own dispose (the managers are plugin-owned).
        const markProvider = (current: Parameters<typeof plugin.canvas3d.mark>[0], action: Parameters<typeof plugin.canvas3d.mark>[1]) => {
          if (!plugin.canvas3d) return;
          // the contract passes the WHOLE {loci, repr} carrier — applyMark
          // destructures it; a bare loci would arrive as {repr: undefined,
          // loci: undefined} and every repr's mark would refuse the ghost
          plugin.canvas3d.mark(current, action);
        };
        plugin.managers.interactivity.lociHighlights?.addProvider(markProvider as never);

        // fetch the raw map bytes through the (path-checked) outputs API.
        // Retry with backoff: in dev, Turbopack compiles the route on first
        // hit and a request can transiently fail mid-compile — an instant
        // error here would kick users to the slice fallback even though the
        // viewer itself is fine.
        setStage("download");
        let res: Response | null = null;
        let lastErr: unknown = null;
        for (let attempt = 0; attempt < 4 && !res; attempt++) {
          if (attempt > 0) {
            await new Promise((r) => setTimeout(r, 1500 * attempt));
          }
          try {
            const r = await fetch(
              `/api/jobs/${jobId}/outputs/file?path=${encodeURIComponent(path)}&format=raw`
            );
            if (r.ok) res = r;
            else if (r.status >= 500 || r.status === 429) lastErr = new Error(`HTTP ${r.status}`);
            else {
              // 4xx is definitive (bad path / not a map) — no retry
              throw new Error(`map download failed (HTTP ${r.status})`);
            }
          } catch (err) {
            // network-level failure (server compiling) — retry unless it was
            // our own 4xx Error
            if (err instanceof Error && err.message.startsWith("map download failed")) throw err;
            lastErr = err;
          }
        }
        if (!res) {
          throw new Error(
            `map download failed (${lastErr instanceof Error ? lastErr.message : "network"})`
          );
        }
        const fetched = new Uint8Array(await res.arrayBuffer());
        console.debug("[molstar] map fetched", fetched.byteLength);
        // t1113 — the header sanitizer: zero-filled MAPC/MAPR/MAPS threw
        // "bad axis order" inside Mol*'s volume builder, and the zero-filled
        // cell angles poisoned the grid transform (non-invertible matrix →
        // RangeError in the isosurface geometry) — the isosurface never
        // rendered (the survey's whole story). The sanitizer rewrites the
        // MRC2014 defaults on a copy.
        const { bytes: buf, corrected, cured } = sanitizeMrcHeader(fetched);
        if (corrected) console.debug(`[molstar] header sanitized (${cured.join(" · ")})`, name);

        const [{ RawData, ParseCcp4 }, { VolumeFromCcp4 }, { VolumeRepresentation3D, ShapeRepresentation3D }, { Volume }, { Grid }] =
          await Promise.all([
            import("molstar/lib/mol-plugin-state/transforms/data"),
            import("molstar/lib/mol-plugin-state/transforms/volume"),
            import("molstar/lib/mol-plugin-state/transforms/representation"),
            import("molstar/lib/mol-model/volume"),
            import("molstar/lib/mol-model/volume/grid"),
          ]);
        VolumeReprRef.current = VolumeRepresentation3D;
        // t1130 — the same module exports the shape world's repr (the mesh
        // face's visual node rides it)
        ShapeRepresentation3DRef.current = ShapeRepresentation3D;
        IsoValueRef.current = Volume.IsoValue;
        GridRef.current = Grid;

        // the dialog can close while the map is in flight — the cleanup
        // nulled `plugin` (and everything else); touching it here threw
        // "Cannot read properties of null (reading 'build')" into the
        // console as a failed init (observed live: Esc during the fetch).
        // Disposed means gone: leave silently, there is nothing to build.
        if (disposed) return;

        setStage("scene");
        const b = plugin.build();
        const data = b.toRoot().apply(RawData, { data: buf, label: name }); // buf = the sanitized bytes (t1113)
        const parsed = data.apply(ParseCcp4, {});
        const vol = parsed.apply(VolumeFromCcp4, { entryId: "map" });
        const repr = vol.apply(VolumeRepresentation3D, {
          type: {
            name: "isosurface",
            // t1113 — an EXPLICIT inside-the-data creation isoValue (half a
            // σ above the mean — inside ANY map with σ > 0), never the
            // library's at-peak relative-2 default; the contour pump then
            // applies the user's real σ through the empty-surface clamp.
            params: { isoValue: IsoValueRef.current.relative(0.5) },
          },
          colorTheme: { name: "uniform", params: { value: 0xffae42 } },
          sizeTheme: { name: "uniform", params: {} },
        });
        await b.commit();
        reprRef.current = repr;
        volRef.current = vol;
        console.debug("[molstar] state committed");

        // surface the grid stats for the absolute-threshold readout
        try {
          for (const cell of plugin.state.data.cells.values()) {
            const obj = (cell as any)?.obj;
            // SO.Volume.Data's type name is "Volume" (capital V)
            const v = obj?.type?.name === "Volume" ? obj.data : null;
            const s = v?.grid?.stats;
            if (s && Number.isFinite(s.sigma) && s.sigma > 0) {
              const full: GridStats = {
                min: Number(s.min),
                max: Number(s.max),
                mean: Number(s.mean),
                sigma: Number(s.sigma),
              };
              setStats(full);
              statsRef.current = full;
              // inverted map: flip the contour to the negative side once,
              // automatically — otherwise a positive σ surface shows only
              // solvent noise and the map looks "empty"
              if (isInvertedStats(full)) {
                setSign(-1);
                setInvertedNote(true);
              }
              break;
            }
          }
        } catch {
          /* readout-only */
        }

        // t906 — mirror the grid dims (readout-only): the FIRST Volume cell
        // with usable dims, the same first-cell convention gridDims() and
        // clipBox() speak inside the plugin callbacks (overlay maps land
        // after the main map, so the first cell stays the main map).
        try {
          for (const cell of plugin.state.data.cells.values()) {
            const obj = (cell as any)?.obj;
            const v = obj?.type?.name === "Volume" ? obj.data : null;
            const d = v?.grid?.cells?.space?.dimensions;
            if (
              Array.isArray(d) &&
              d.length === 3 &&
              d.every((n: unknown) => Number.isFinite(n) && Number.isInteger(n) && (n as number) > 1)
            ) {
              const triple = [Number(d[0]), Number(d[1]), Number(d[2])] as [number, number, number];
              gridDimsRef.current = triple;
              setGridDims(triple);
              break;
            }
          }
        } catch {
          /* readout-only */
        }

        // frame the map: t1145's camera-fit door — patience (the isosurface
        // geometry bakes async; a small viewport's first read can be radius
        // 0) + the fallback chain (visible sphere → whole-scene sphere →
        // Reset). Non-blocking — camera framing is cosmetic.
        void (async () => {
          try {
            await new Promise((r) => setTimeout(r, 300));
            if (disposed) return;
            await fitSceneCamera(plugin, { ...FIT_PATIENCE.init, disposed: () => disposed });
          } catch {
            /* camera framing is cosmetic */
          }
        })();

        if (!disposed) {
          setPhase("ready");
          console.debug("[molstar] ready");
        }
        // t867 — the embed's own chrome speaks: Mol* ships icon-only
        // toolbar buttons whose only accessible name is a `title` tooltip
        // — invisible to a name chain that stops at textContent, and weak
        // for keyboard and touch users (a tooltip never shows on focus).
        // One pass now, two late sweeps (the chrome that mounts with the
        // layout controls), copying each title onto an aria-label.
        // Idempotent by construction: only EMPTY aria-labels are filled;
        // the title stays (the hover voice). The census's ruler also grew
        // the title fallback (the t867 growth) — defense in depth.
        const labelChrome = () => {
          try {
            document
              .querySelectorAll<HTMLElement>(".msp-btn[title]")
              .forEach((b) => {
                if (!b.getAttribute("aria-label")) {
                  const t = (b.getAttribute("title") || "").trim();
                  if (t) b.setAttribute("aria-label", t);
                }
              });
          } catch {
            /* best-effort: the ruler's title fallback still names them */
          }
        };
        if (!disposed) labelChrome();
        labelTimers.push(setTimeout(labelChrome, 1500));
        labelTimers.push(setTimeout(labelChrome, 4000));
      } catch (err) {
        console.error("[molstar] init failed", err);
        if (!disposed) {
          setError(err instanceof Error ? err.message : "Mol* failed to initialize");
          setPhase("error");
        }
      }
    };

    void init();
    return () => {
      disposed = true;
      labelTimers.forEach(clearTimeout);
      disposePlugin();
      pluginRef.current = null;
      reprRef.current = null;
      volRef.current = null;
      sliceRef.current = null;
    };
  }, [jobId, path, name]);

  // live follow — when the room's look flips mid-session, re-paint the
  // viewport so the canvas never fights it. The SIGNAL is a MutationObserver
  // on <html>'s class, not next-themes' resolvedTheme: the class IS the
  // render contract of class-based dark mode (found live: a toggle flipped
  // the class while resolvedTheme never reached this subtree — whichever
  // topology owns the toggle, the observer fires exactly when the pixels
  // change). A no-op while the plugin hasn't materialized (init applies the
  // current room itself, so there is no ordering gap).
  useEffect(() => {
    const apply = () => {
      const c3d = pluginRef.current?.canvas3d;
      if (!c3d) return;
      const dark = document.documentElement.classList.contains("dark");
      const target = dark ? appViewportBg() : nativeCanvasBgRef.current;
      console.debug(`[viewport-theme] room flipped dark=${dark} native=${nativeCanvasBgRef.current ? "yes" : "null"}`);
      if (target) c3d.setProps({ renderer: { backgroundColor: target } });
    };
    const obs = new MutationObserver(apply);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  /* ---------------- contour updates (transform-state) --------------- */

  // latest σ requested by the user (the slider can outrun the async commits)
  const sigmaRef = useRef(sigma);
  const signRef = useRef(sign);
  const updatePending = useRef(false);
  // t1113 — the stats mirror the contour clamp reads (the pump runs async;
  // React state would lag one render behind the commit it gates)
  const statsRef = useRef<GridStats | null>(null);
  useEffect(() => {
    sigmaRef.current = sigma;
    signRef.current = sign;
    // t280 — the ortho panel's header chip and export footer speak the
    // contour: every σ change (slider, preset, restored bookmark — this
    // effect runs on mount too) echoes to the 2D side. Late listeners are
    // covered by the ORTHO_SIGMA_REQUEST pull below.
    window.dispatchEvent(new CustomEvent(ORTHO_SIGMA_STATE_EVENT, { detail: { sigma, sign } }));
    void pumpContour();
  }, [sigma, sign]);

  // t280 — the pull channel: a mounting (or re-mounting) ortho panel asks
  // for the CURRENT contour; answer from the ref, not the state — the
  // ref is the same "what the screen shows right now" source the bookmark
  // capture reads, so chip and bookmarks can never disagree.
  useEffect(() => {
    const onSigmaRequest = () => {
      window.dispatchEvent(
        new CustomEvent(ORTHO_SIGMA_STATE_EVENT, {
          detail: { sigma: sigmaRef.current, sign: signRef.current },
        })
      );
    };
    window.addEventListener(ORTHO_SIGMA_REQUEST_EVENT, onSigmaRequest);
    return () => window.removeEventListener(ORTHO_SIGMA_REQUEST_EVENT, onSigmaRequest);
  }, []);

  // t283 — the SET channel completes the σ family: STATE echoes (3D→2D),
  // REQUEST pulls (2D→3D), SET commands (2D→3D). The histogram strip is a
  // contour PICKER — clicking a density sends it here; the clamp is the
  // slider's own restore bounds ([0.05, 10]), the sign follows the clicked
  // side of the mean, and the existing [sigma, sign] effect does the rest
  // (pump + STATE echo) — the chip and the cut line converge on their own.
  /* ---------------- the σ door's memory (t1147) ---------------- */

  // The levels the user SETTLED on for this map (a drag that never
  // committed remembers nothing — the settle is the memory's unit).
  // Restored per job on mount; written by the persist effect after real
  // changes (never render — the #13 law rides the t1135 persist shape).
  const [sigmaHistory, setSigmaHistory] = useState<number[]>([]);
  const rememberSigma = useCallback((s: number) => {
    if (!Number.isFinite(s)) return;
    setSigmaHistory((prev) => pushContourLevel(prev, s));
  }, []);
  useEffect(() => {
    // the restore face: this map's remembered levels ride back on open
    setSigmaHistory(readContourHistory(window.localStorage, jobId));
  }, [jobId]);
  useEffect(() => {
    // the persist face: write after real changes through the ONE father —
    // an empty memory removes the key (absence is never written); a
    // refusing store degrades to false (cosmetic memory, never a throw)
    writeContourHistory(window.localStorage, jobId, sigmaHistory);
  }, [sigmaHistory, jobId]);
  useEffect(() => {
    const onSigmaSet = (e: Event) => {
      const d = (e as CustomEvent<Partial<{ sigma: number; sign: number }>>).detail;
      if (!d || typeof d.sigma !== "number" || !Number.isFinite(d.sigma)) return;
      const s = Math.min(10, Math.max(0.05, d.sigma));
      const sg: 1 | -1 = d.sign === -1 ? -1 : 1;
      if (Math.abs(sigmaRef.current - s) > 1e-6) setSigma(s);
      if (signRef.current !== sg) setSign(sg);
      // t1147 — the histogram pick IS a settle: the user chose this level
      // BY EYE on the 2D strip — exactly the level worth remembering.
      rememberSigma(s);
    };
    window.addEventListener(ORTHO_SIGMA_SET_EVENT, onSigmaSet);
    return () => window.removeEventListener(ORTHO_SIGMA_SET_EVENT, onSigmaSet);
  }, []);

  const commitContour = async (value: number, dir: 1 | -1) => {
    const plugin = pluginRef.current;
    const repr = reprRef.current;
    const VolumeRepresentation3D = VolumeReprRef.current;
    const IsoValue = IsoValueRef.current;
    if (!plugin || !repr || !VolumeRepresentation3D || !IsoValue) throw new Error("not ready");
    // one build for the main map AND every overlay — overlays track the σ
    // slider in RELATIVE units, so each volume resolves the threshold
    // against its own stats (identical for half-maps, sensible for classes)
    const b = plugin.build();
    b.to(repr).update(VolumeRepresentation3D, (old: any) => ({
      ...old,
      type: {
        ...old.type,
        params: {
          ...old.type?.params,
          isoValue: IsoValue.relative(dir * value),
        },
      },
    }));
    for (const [oPath, { repr: oRepr }] of overlayReprsRef.current) {
      const offset = overlayOffsetsRef.current.get(oPath) ?? 0;
      b.to(oRepr).update(VolumeRepresentation3D, (old: any) => ({
        ...old,
        type: {
          ...old.type,
          params: {
            ...old.type?.params,
            isoValue: IsoValue.relative(dir * Math.max(0.05, value + offset)),
          },
        },
      }));
    }
    await b.commit();
  };

  const pumpContour = async () => {
    if (phase !== "ready") return; // nothing to update until the repr exists
    if (updatePending.current) return; // the in-flight commit re-checks below
    updatePending.current = true;
    try {
      let s = sigmaRef.current;
      let d = signRef.current;
      // t1113 — the EMPTY-SURFACE clamp: a contour at-or-beyond the map's own
      // peak marches zero voxels, and Mol*'s isosurface hands its spatial
      // grid the degenerate bounding box (RangeError: new Uint32Array(-Infinity))
      // — the viewport stays empty forever. A noise-grade map (σ ≈ half its
      // range) puts the 2σ default right AT the peak. The clamp pulls the
      // contour to 0.9 × the peak side's range (in σ units) — a real map
      // (peaks ≫ 2σ) never feels it, and the UI chip speaks the clamped truth.
      const st = statsRef.current;
      if (st && Number.isFinite(st.sigma) && st.sigma > 0 && Number.isFinite(st.max) && Number.isFinite(st.min)) {
        const abs = st.mean + d * s * st.sigma;
        const over = d === 1 ? abs >= st.max : abs <= st.min;
        if (over) {
          const peak = d === 1 ? st.max - st.mean : st.mean - st.min;
          s = Math.max(0.05, Math.round(((peak * 0.9) / st.sigma) * 100) / 100);
          sigmaRef.current = s;
          setSigma(s); // the chip and slider speak the clamped truth
        }
      }
      for (;;) {
        await commitContour(s, d);
        if (s === sigmaRef.current && d === signRef.current) break; // nothing newer arrived
        s = sigmaRef.current; // slider moved while committing — apply the newest
        d = signRef.current;
      }
    } catch (err) {
      console.debug("[molstar] contour update skipped", err);
    } finally {
      updatePending.current = false;
    }
  };

  /** next unused overlay color (cycles once the palette is exhausted) */
  const pickOverlayColor = (): string => {
    const used = new Set(overlays.map((o) => o.color));
    return OVERLAY_COLORS.find((c) => !used.has(c)) ?? OVERLAY_COLORS[overlays.length % OVERLAY_COLORS.length];
  };

  /** list other .mrc outputs of this job (lazy — first Layers panel open).
   *  The outputs route walks the workdir, so ANY map file the engine (or a
   *  user) dropped into the job folder is offered here. */
  const loadMapChoices = async () => {
    if (choicesLoading) return;
    setChoicesLoading(true);
    try {
      const r = await fetch(`/api/jobs/${jobId}/outputs`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const json = await r.json();
      const files: MapChoice[] = (json?.files ?? [])
        .filter((f: { kind: string; path: string }) => f.kind === "mrc" && f.path !== path)
        .map((f: { path: string; name: string; label?: string; size: number }) => ({
          path: f.path,
          name: f.name,
          label: f.label,
          size: f.size,
        }));
      setMapChoices(files);
    } catch {
      setMapChoices([]); // honest empty state; the panel offers a retry via reopen
    } finally {
      setChoicesLoading(false);
    }
  };

  /** fetch raw map bytes with one retry (dev route-compile blips) */
  const fetchMapBytes = async (filePath: string): Promise<Uint8Array> => {
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 1200));
      try {
        const r = await fetch(
          `/api/jobs/${jobId}/outputs/file?path=${encodeURIComponent(filePath)}&format=raw`
        );
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        // t1113 — same sanitizer as the main map path: overlays ride the
        // same ParseCcp4 door and die on the same zero-filled headers
        const fetched = sanitizeMrcHeader(new Uint8Array(await r.arrayBuffer()));
        if (fetched.corrected) console.debug(`[molstar] header sanitized (overlay: ${fetched.cured.join(" · ")})`, filePath);
        return fetched.bytes;
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr instanceof Error ? lastErr : new Error("map download failed");
  };

  /** add a comparison volume: own state subtree, distinct color, translucent
   *  surface, contoured at the CURRENT σ (and following it from then on).
   *  `preset` re-applies a saved session's look (see overlay persistence);
   *  `silent` suppresses the error toast for auto-restores. */
  const addOverlay = async (
    choice: MapChoice,
    preset?: { color?: string; alpha?: number; sigmaOffset?: number; silent?: boolean },
  ) => {
    if (overlayReprsRef.current.has(choice.path)) return;
    const plugin = pluginRef.current;
    const VolumeRepresentation3D = VolumeReprRef.current;
    const IsoValue = IsoValueRef.current;
    if (!plugin || !VolumeRepresentation3D || !IsoValue) return;
    setOverlayBusy(choice.path);
    try {
      const bytes = await fetchMapBytes(choice.path);
      // the plugin may have been torn down while the bytes were downloading
      if (pluginRef.current !== plugin || disposedOverlayGuard.current) return;
      const [{ RawData, ParseCcp4 }, { VolumeFromCcp4 }] = await Promise.all([
        import("molstar/lib/mol-plugin-state/transforms/data"),
        import("molstar/lib/mol-plugin-state/transforms/volume"),
      ]);
      const color = preset?.color ?? pickOverlayColor();
      const label = choice.label ?? choice.name.replace(/\.[^.]+$/, "");
      const alpha = preset?.alpha ?? OVERLAY_ALPHA;
      const offset = preset?.sigmaOffset ?? 0;
      const b = plugin.build();
      const data = b.toRoot().apply(RawData, { data: bytes, label });
      const parsed = data.apply(ParseCcp4, {});
      const vol = parsed.apply(VolumeFromCcp4, { entryId: `overlay-${overlaySeqRef.current++}` });
      const repr = vol.apply(VolumeRepresentation3D, {
        type: {
          name: "isosurface",
          params: {
            isoValue: IsoValue.relative(
              signRef.current * Math.max(0.05, sigmaRef.current + offset)
            ),
            alpha,
          },
        },
        colorTheme: { name: "uniform", params: { value: Number.parseInt(color.slice(1), 16) } },
        sizeTheme: { name: "uniform", params: {} },
      });
      await b.commit();
      overlayReprsRef.current.set(choice.path, { data, vol, repr });
      overlayOffsetsRef.current.set(choice.path, offset);
      setOverlays((o) => [...o, { path: choice.path, name: label, color, alpha, sigmaOffset: offset }]);
    } catch (err) {
      if (preset?.silent) {
        console.debug("[molstar] overlay restore skipped", choice.path, err);
      } else {
        toast({
          title: "Could not overlay map",
          description: err instanceof Error ? err.message : "Failed to load the comparison map.",
          variant: "destructive",
        });
      }
    } finally {
      setOverlayBusy(null);
    }
  };

  /** remove an overlay: delete its whole subtree (RawData→…→repr). The
   *  builder's delete() needs the raw node REF (the To selector itself does
   *  not resolve — mol* silently no-ops) and the RawData node is the root
   *  of the chain, so one delete takes the entire subtree with it. */
  const removeOverlay = async (filePath: string) => {
    const plugin = pluginRef.current;
    const entry = overlayReprsRef.current.get(filePath);
    if (!plugin || !entry) return;
    try {
      const b = plugin.build();
      b.delete(entry.data.ref);
      await b.commit();
    } catch {
      /* the subtree may already be gone (plugin teardown race) — still drop
         the UI row so the panel never shows a ghost entry */
    }
    overlayReprsRef.current.delete(filePath);
    overlayOffsetsRef.current.delete(filePath);
    overlayRemovedRef.current.add(filePath); // merge tombstone — see putOverlaySession
    setOverlays((o) => o.filter((x) => x.path !== filePath));
  };

  /** per-overlay surface opacity (debounced commit — slider fires fast) */
  const overlayAlphaTimer = useRef<Map<string, number>>(new Map());
  const setOverlayAlpha = (filePath: string, alpha: number) => {
    setOverlays((o) => o.map((x) => (x.path === filePath ? { ...x, alpha } : x)));
    const prev = overlayAlphaTimer.current.get(filePath);
    if (prev) window.clearTimeout(prev);
    overlayAlphaTimer.current.set(
      filePath,
      window.setTimeout(async () => {
        overlayAlphaTimer.current.delete(filePath);
        const plugin = pluginRef.current;
        const entry = overlayReprsRef.current.get(filePath);
        const VolumeRepresentation3D = VolumeReprRef.current;
        if (!plugin || !entry || !VolumeRepresentation3D) return;
        try {
          await plugin
            .build()
            .to(entry.repr)
            .update(VolumeRepresentation3D, (old: any) => ({
              ...old,
              type: { ...old.type, params: { ...old.type?.params, alpha } },
            }))
            .commit();
        } catch {
          /* cosmetic — next slider tick retries */
        }
      }, 140),
    );
  };

  /** per-overlay σ offset (debounced commit — recontours just this map;
   *  the shared slider keeps working since commitContour reads the ref) */
  const overlaySigmaTimer = useRef<Map<string, number>>(new Map());
  const setOverlaySigma = (filePath: string, offset: number) => {
    overlayOffsetsRef.current.set(filePath, offset);
    setOverlays((o) => o.map((x) => (x.path === filePath ? { ...x, sigmaOffset: offset } : x)));
    const prev = overlaySigmaTimer.current.get(filePath);
    if (prev) window.clearTimeout(prev);
    overlaySigmaTimer.current.set(
      filePath,
      window.setTimeout(async () => {
        overlaySigmaTimer.current.delete(filePath);
        const plugin = pluginRef.current;
        const entry = overlayReprsRef.current.get(filePath);
        const VolumeRepresentation3D = VolumeReprRef.current;
        const IsoValue = IsoValueRef.current;
        if (!plugin || !entry || !VolumeRepresentation3D || !IsoValue) return;
        try {
          await plugin
            .build()
            .to(entry.repr)
            .update(VolumeRepresentation3D, (old: any) => ({
              ...old,
              type: {
                ...old.type,
                params: {
                  ...old.type?.params,
                  isoValue: IsoValue.relative(
                    signRef.current * Math.max(0.05, sigmaRef.current + offset)
                  ),
                },
              },
            }))
            .commit();
        } catch {
          /* cosmetic — the next slider tick or σ change retries */
        }
      }, 140),
    );
  };

  /** per-overlay color — one immediate commit (a click, not a drag); the
   *  legend chips in the Layers panel AND the exported figure footer both
   *  read from the same overlays state, so they follow for free */
  const setOverlayColor = async (filePath: string, color: string) => {
    setOverlays((o) => o.map((x) => (x.path === filePath ? { ...x, color } : x)));
    const plugin = pluginRef.current;
    const entry = overlayReprsRef.current.get(filePath);
    const VolumeRepresentation3D = VolumeReprRef.current;
    if (!plugin || !entry || !VolumeRepresentation3D) return;
    try {
      await plugin
        .build()
        .to(entry.repr)
        .update(VolumeRepresentation3D, (old: any) => ({
          ...old,
          colorTheme: {
            ...old.colorTheme,
            params: { ...old.colorTheme?.params, value: Number.parseInt(color.slice(1), 16) },
          },
        }))
        .commit();
    } catch {
      /* cosmetic — picking the swatch again retries */
    }
  };

  /** teardown raced against a pending overlay download — checked after await */
  const disposedOverlayGuard = useRef(false);
  useEffect(() => {
    disposedOverlayGuard.current = false;
    return () => {
      disposedOverlayGuard.current = true;
      for (const t of overlayAlphaTimer.current.values()) window.clearTimeout(t);
      overlayAlphaTimer.current.clear();
      for (const t of overlaySigmaTimer.current.values()) window.clearTimeout(t);
      overlaySigmaTimer.current.clear();
    };
  }, []);

  /* ---------------- overlay session persistence ------------------------ */
  // The Layers setup (which maps, colors, opacities, σ nudges) is a WORKING
  // session — coming back to the job should restore it, not rebuild it from
  // scratch. Two mirrors: localStorage (instant, per browser) and a server
  // row /api/jobs/:id/overlay-session (debounced) so the session follows
  // the JOB across browsers and devices. Entries whose map left the
  // outputs are dropped on restore and both mirrors are rewritten honestly.
  const OVERLAY_KEY = `cryoflow.mol-overlays:${jobId}`;
  // the save effect must not run until the restore attempt has finished —
  // otherwise the initial empty `overlays` render would wipe the saved
  // session BEFORE it was ever read
  const overlayRestoreDoneRef = useRef(false);
  const overlayRestoreKeyRef = useRef("");
  // server mirror state: debounce timer + latest payload for flush-on-unmount
  const overlaySyncTimerRef = useRef<number | null>(null);
  const overlayLastPayloadRef = useRef<Array<{ path: string; name: string; color: string; alpha: number; sigmaOffset: number }>>([]);
  // paths removed since the last server flush — tombstones so a merge-mode
  // PUT can never resurrect an overlay this browser explicitly deleted
  const overlayRemovedRef = useRef<Set<string>>(new Set());
  /** PUT ordering: the debounced flush, the restore self-heal (replace) and
   *  the unmount flush all fire the same endpoint — snapshots are taken in
   *  order, but the requests run concurrently and can COMMIT out of order
   *  (same transport race the bookmark PUTs hit: an older merge landing
   *  after a newer replace resurrects dropped entries). Serialize every
   *  overlay PUT through a chain so the server observes the exact sequence
   *  this browser produced. The chain never rejects, so one failed request
   *  cannot poison the next. */
  const overlayChainRef = useRef<Promise<unknown>>(Promise.resolve());
  /** push a session snapshot to the job's server row — best-effort by
   *  design: localStorage stays the instant, offline-capable mirror.
   *  mode "merge" (default) lets paths this browser never saw survive a
   *  concurrent edit in another browser; "replace" is the restore
   *  self-heal, which has validated against the live outputs. */
  const putOverlaySession = (
    entries: Array<{ path: string; name: string; color: string; alpha: number; sigmaOffset: number }>,
    opts: { mode?: "merge" | "replace" } = {},
  ) => {
    const mode = opts.mode ?? "merge";
    const body: Record<string, unknown> = { entries, mode };
    if (mode === "merge" && overlayRemovedRef.current.size > 0) {
      body.removedPaths = [...overlayRemovedRef.current];
    }
    const go = async () => {
      try {
        await overlayChainRef.current;
        await fetch(`/api/jobs/${jobId}/overlay-session`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          keepalive: true,
        });
        if (mode === "merge") overlayRemovedRef.current.clear(); // delivered in order
      } catch {
        /* offline / dev server restarting — the local copy still holds it;
           tombstones stay accumulated and ride the next flush */
      }
    };
    overlayChainRef.current = go();
    return overlayChainRef.current;
  };

  useEffect(() => {
    if (!overlayRestoreDoneRef.current) return; // restore owns storage first
    const payload = overlays.map(({ path, name, color, alpha, sigmaOffset }) => ({
      path,
      name,
      color,
      alpha,
      sigmaOffset,
    }));
    try {
      if (payload.length === 0) localStorage.removeItem(OVERLAY_KEY);
      else localStorage.setItem(OVERLAY_KEY, JSON.stringify(payload));
    } catch {
      /* private mode — session lives for this visit only */
    }
    // debounced server mirror so the session follows the JOB across
    // browsers and devices (typing in the hex field or dragging opacity
    // must not fire a request per keystroke / frame)
    overlayLastPayloadRef.current = payload;
    if (overlaySyncTimerRef.current) window.clearTimeout(overlaySyncTimerRef.current);
    overlaySyncTimerRef.current = window.setTimeout(() => {
      overlaySyncTimerRef.current = null;
      void putOverlaySession(payload);
    }, 900);
  }, [overlays, OVERLAY_KEY]);

  useEffect(() => {
    if (phase !== "ready") return;
    const restoreKey = `${jobId}|${path}`;
    if (overlayRestoreKeyRef.current === restoreKey) return;
    overlayRestoreKeyRef.current = restoreKey;
    void (async () => {
      let saved: Array<{ path: string; name: string; color: string; alpha: number; sigmaOffset: number }> = [];
      try {
        saved = JSON.parse(localStorage.getItem(OVERLAY_KEY) ?? "[]");
      } catch {
        saved = [];
      }
      // the SERVER session wins when it has entries — it follows the job
      // across browsers and devices; localStorage is the same-browser /
      // offline fallback. 2.5 s cap: a stalled request must never delay
      // the viewer coming up.
      try {
        const ctl = new AbortController();
        const timer = window.setTimeout(() => ctl.abort(), 2500);
        const r = await fetch(`/api/jobs/${jobId}/overlay-session`, { signal: ctl.signal });
        window.clearTimeout(timer);
        if (r.ok) {
          const j = await r.json();
          if (Array.isArray(j?.entries) && j.entries.length > 0) saved = j.entries;
        }
      } catch {
        /* offline / timeout — the local copy restores the session */
      }
      if (!Array.isArray(saved) || saved.length === 0) {
        overlayRestoreDoneRef.current = true;
        return;
      }
      try {
        const r = await fetch(`/api/jobs/${jobId}/outputs`);
        if (!r.ok) return; // transient — storage kept, retry on next mount
        const json = await r.json();
        const files: MapChoice[] = (json?.files ?? [])
          .filter((f: { kind: string; path: string }) => f.kind === "mrc" && f.path !== path)
          .map((f: { path: string; name: string; label?: string; size: number }) => ({
            path: f.path,
            name: f.name,
            label: f.label,
            size: f.size,
          }));
        const matches = saved.filter(
          (s) =>
            files.some((f) => f.path === s.path) &&
            typeof s.color === "string" &&
            /^#[0-9a-f]{6}$/.test(s.color) &&
            !overlayReprsRef.current.has(s.path),
        );
        // storage rewritten WITHOUT the stale entries (and only once the
        // live listing — the source of truth for what still exists — read).
        // The server mirror is rewritten too: a restore that dropped stale
        // entries must heal BOTH copies, not leave a phantom row behind
        // waiting for an unrelated edit.
        try {
          if (matches.length === 0) localStorage.removeItem(OVERLAY_KEY);
          else if (matches.length !== saved.length) localStorage.setItem(OVERLAY_KEY, JSON.stringify(matches));
        } catch {
          /* private mode */
        }
        if (matches.length !== saved.length) void putOverlaySession(matches, { mode: "replace" });
        let restored = 0;
        for (const m of matches) {
          const choice = files.find((f) => f.path === m.path);
          if (!choice) continue;
          const before = overlayReprsRef.current.size;
          await addOverlay(choice, {
            color: m.color,
            alpha: typeof m.alpha === "number" ? Math.min(1, Math.max(0.15, m.alpha)) : undefined,
            sigmaOffset: typeof m.sigmaOffset === "number" ? m.sigmaOffset : undefined,
            silent: true,
          });
          if (overlayReprsRef.current.size > before) restored++;
        }
        if (restored > 0 && !disposedOverlayGuard.current) {
          toast({
            title: `Restored ${restored} overlay map${restored > 1 ? "s" : ""}`,
            description: "Your Layers setup from the last visit to this job.",
          });
        }
      } catch (err) {
        console.debug("[molstar] overlay restore skipped", err);
      } finally {
        overlayRestoreDoneRef.current = true;
      }
    })();
  }, [phase, OVERLAY_KEY]);

  const resetCamera = () => {
    const plugin = pluginRef.current;
    if (!plugin) return;
    void (async () => {
      try {
        const { PluginCommands } = await import("molstar/lib/mol-plugin/commands");
        await PluginCommands.Camera.Reset(plugin, {});
      } catch {
        /* cosmetic */
      }
    })();
  };

  /* ---------------- standard view orientations ------------------------- */
  // Axis-aligned presets are the daily bread of cryo-EM inspection — look
  // straight down X/Y/Z to judge anisotropy, check the top/bottom of the
  // box, or return to the default ¾ view. The swing keeps the current
  // target + zoom radius and only changes the view line (dir = camera→
  // target, up = screen north), eased over 320 ms.
  //
  // t557 — getInvariantFocus, NOT focus(). Camera.focus() runs dir AND up
  // through Vec3.matchDirection(requested, CURRENT), which keeps the SIGN
  // that agrees with the camera's current side of the target (dot > 0 ?
  // copy : negate) — a "Front" press from the back half of the orbit
  // silently lands you on the BACK, and the ⌖ jump could face the cut
  // from the wrong side (tile chirality then mirrors). Found live while
  // proving the adopt→⌖ round trip: the probed camera sat at exactly −n
  // after a ⌖ that asked for +n. The invariant variant copies dir/up
  // verbatim; the same eased setState(durationMs) does the animating.
  const VIEW_PRESETS: Array<{ key: string; label: string; dir: [number, number, number]; up: [number, number, number] }> = [
    { key: "front", label: "Front", dir: [0, 0, -1], up: [0, 1, 0] },
    { key: "back", label: "Back", dir: [0, 0, 1], up: [0, 1, 0] },
    { key: "left", label: "Left", dir: [1, 0, 0], up: [0, 1, 0] },
    { key: "right", label: "Right", dir: [-1, 0, 0], up: [0, 1, 0] },
    { key: "top", label: "Top", dir: [0, -1, 0], up: [0, 0, -1] },
    { key: "bottom", label: "Bottom", dir: [0, 1, 0], up: [0, 0, 1] },
  ];
  const applyViewPreset = (dir: [number, number, number], up: [number, number, number]) => {
    const cam = pluginRef.current?.canvas3d?.camera;
    if (!cam) return;
    const st = cam.state;
    const target = Array.from(st.target ?? [0, 0, 0]) as [number, number, number];
    const radius = Number(st.radius) || 0;
    if (!(radius > 0)) return; // nothing framed yet — both focus variants ignore it
    const snap = cam.getInvariantFocus(
      target as unknown as Parameters<typeof cam.getInvariantFocus>[0],
      radius,
      up as unknown as Parameters<typeof cam.getInvariantFocus>[2],
      dir as unknown as Parameters<typeof cam.getInvariantFocus>[3],
    );
    cam.setState(snap, 320);
  };
  // keyboard: 1-6 swing to the matching axis view, 0 returns to the default
  // ¾ view — same muscle memory as the canvas (0 = reset). B quick-saves the
  // pose. t829 adds the SCRUB keys — the two most-visited instruments get a
  // keyboard face: [ / ] step the contour σ (relative ×1.05, so the same
  // tap means fine tuning at 0.6σ and coarser moves at 8σ), F flips the
  // density sign, X/Y/Z cut the section plane at that axis (turning it on
  // if it slept), and , / . (with shift: < / >) scrub the plane along its
  // axis once it is on — the panel is closed when the plane sleeps, so the
  // scrub keys deliberately do nothing then: no spooky action on an
  // invisible plane. t908 gives the OBLIQUE plane its verbs: C toggles the
  // 3D cut (a cut out retires; none out wakes the sleeping block and cuts
  // at its plane — the X/Y/Z wake law), J faces the camera down the block's
  // plane (⌖ — the block refuses when it sleeps), A adopts the view (⤸ —
  // the block wakes BY CAMERA), and ; / ' (shift: : / ") nudge the cut's
  // depth along its own normal (fine = the slider's 2%, shift the coarser
  // 10% — the < > law; the block refuses when it sleeps). The verbs ride
  // the ONE verb wire and the block executes with its own hands — every
  // provenance/flash/debounce law the buttons obey, the keys obey.
  // Scoped to the viewer being ready; form fields and
  // open menus keep their keys.
  useEffect(() => {
    if (phase !== "ready") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (
        t instanceof HTMLElement &&
        (t.closest("input, textarea, select, [contenteditable='true']") != null || t.isContentEditable)
      )
        return;
      if (document.querySelector('[role="menu"][data-state="open"]')) return;
      // t831 — the world behind a FOREIGN modal falls silent: keys firing
      // under a mask drive an invisible 3D world — the same spooky action
      // the scrub verbs' ON-guard refused. The house's open-surface truth
      // is the witness, read at the TOP of the portal stack (the last
      // open surface is the one painted on top): when the topmost modal
      // is THIS viewer's own dialog, the keys are its keyboard face (the
      // t829 contract — the standard drive-in stacks the viewer over the
      // job report, and the keys stayed live there); when a foreign modal
      // tops the stack (quick-look, star, the embed's own export door),
      // the world holds its breath. Popovers are non-modal and never
      // count (the door keeps reading its own keymap).
      const topSurface = openTopSurface();
      if (topSurface && !(containerRef.current && topSurface.contains(containerRef.current))) return;
      const cam = pluginRef.current?.canvas3d?.camera;
      if (!cam) return;
      const idx = "123456".indexOf(e.key);
      if (idx >= 0) {
        const p = VIEW_PRESETS[idx];
        e.preventDefault();
        applyViewPreset(p.dir, p.up);
      } else if (e.key === "0") {
        e.preventDefault();
        resetCamera();
      } else if (e.key === "v" || e.key === "V") {
        // t1145 — the fit door's keyboard face: re-frame the camera on the
        // scene's actual extent (patience included — a fresh surface may
        // still be baking). The button beside Reset speaks the same verb.
        e.preventDefault();
        void fitSceneCamera(pluginRef.current, FIT_PATIENCE.verb).catch(() => {});
      } else if (e.key === "b" || e.key === "B") {
        // quick-save: the whole point of a good angle is that it shows up
        // unannounced — B freezes it before it drifts, no naming detour
        e.preventDefault();
        const snapshot = cam.getSnapshot() as unknown as Record<string, unknown>;
        const nm = `View ${bookmarksRef.current.length + 1}`;
        commitBookmarks([
          ...bookmarksRef.current,
          { id: `bm-${Date.now()}`, name: nm, ts: Date.now(), thumb: captureBookmarkThumb(), snapshot, view: captureBookmarkView() },
        ].slice(-8));
        toast({ title: "View saved", description: `“${nm}” (B key) — jump back from the bookmark menu any time.` });
      } else if (e.key === "]" || e.key === "[") {
        // t829 — contour scrub: relative steps so the tap scales with the
        // level (×1.05 per press; at 0.6σ that is 0.03, at 8σ it is 0.4).
        // Two decimals keeps the readout and the slider in exact agreement.
        e.preventDefault();
        const next = e.key === "]"
          ? Math.min(SIGMA_MAX, sigmaRef.current * 1.05)
          : Math.max(SIGMA_MIN, sigmaRef.current / 1.05);
        const settled = Math.round(next * 100) / 100;
        setSigma(settled);
        // t1147 — a key tap is a settle: the level the user landed on
        // rides the memory (a re-picked level moves to the front)
        rememberSigma(settled);
      } else if (e.key === "f" || e.key === "F") {
        // t829 — polarity flip: the flip button's exact verb, on the keys
        e.preventDefault();
        setSign((s) => (s > 0 ? -1 : 1));
      } else if (e.key === "x" || e.key === "y" || e.key === "z" || e.key === "X" || e.key === "Y" || e.key === "Z") {
        // t829 — the section verbs: X/Y/Z cut the plane at that axis,
        // turning it on when it slept (the same intent path the panel's
        // own axis buttons ride, so sliders/landscape/chips all follow)
        e.preventDefault();
        const ax = e.key.toUpperCase() as SliceAxis;
        applySliceIntent({ on: true, axis: ax });
      } else if (e.key === "," || e.key === "." || e.key === "<" || e.key === ">") {
        // t829 — the scrub verbs: nudge the plane along its axis. They
        // demand the plane ON — an invisible plane must not move.
        if (!sliceStateRef.current.on) return;
        e.preventDefault();
        const step = e.key === "<" || e.key === ">" ? 0.1 : 0.02;
        const dir = e.key === "," || e.key === "<" ? -1 : 1;
        const next = Math.min(1, Math.max(0, sliceStateRef.current.pos + dir * step));
        applySliceIntent({ pos: Math.round(next * 100) / 100 });
      } else if (e.key === "c" || e.key === "C") {
        // t908 — the ✂ verb: a cut out retires (the chip's × verb, the ACK
        // follows the block's ✂ face); none out wakes the sleeping block
        // and cuts at its plane (the X/Y/Z wake law — the block expands,
        // the tile loads, the cut rides its own settle debounce)
        e.preventDefault();
        if (obliqueClipRef.current.on) applyObliqueClipIntent({ on: false });
        else window.dispatchEvent(new CustomEvent(OBLIQUE_VERB_EVENT, { detail: { verb: "cut" } satisfies ObliqueVerbDetail }));
      } else if (e.key === "j" || e.key === "J") {
        // t908 — the ⌖ verb: face the camera down the block's plane. The
        // block refuses when it sleeps (the ,/. law — no spooky
        // default-plane jumps); awake, its own jumpToView runs (the
        // provenance chip, the roll-canonical up, the synchronous answer)
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(OBLIQUE_VERB_EVENT, { detail: { verb: "jump" } satisfies ObliqueVerbDetail }));
      } else if (e.key === "a" || e.key === "A") {
        // t908 — the ⤸ verb: the view you're orbiting becomes the cut. The
        // block wakes BY CAMERA (its answer handler sets on itself — the
        // adopt is a wake verb), the provenance ⤸ and the violet flash ride
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(OBLIQUE_VERB_EVENT, { detail: { verb: "adopt" } satisfies ObliqueVerbDetail }));
      } else if (e.key === ";" || e.key === ":" || e.key === "'" || e.key === '"') {
        // t908 — the depth dial: ; ' nudge the cut's offset along its own
        // normal (fine = the slider's own 2%), : " the shift-coarser 10%
        // (the < > law). The block refuses when it sleeps — the same
        // silence the slice's scrub keys speak on an invisible plane
        e.preventDefault();
        const dir = e.key === ";" || e.key === ":" ? -1 : 1;
        const coarse = e.key === ":" || e.key === '"';
        window.dispatchEvent(new CustomEvent(OBLIQUE_VERB_EVENT, { detail: { verb: "offset", dir, coarse } satisfies ObliqueVerbDetail }));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase]);

  /* ---------------- camera view bookmarks ------------------------------ */
  // Named camera poses per job — cryo-EM inspection spends a lot of time
  // hunting for THE angle (channel axis, preferred particle orientation),
  // and bookmarks turn that hunt into a one-time cost. getSnapshot()/
  // setState() are mol*'s own camera serialization (the same mechanism
  // Camera.Reset uses for the initial view); Vec3 extends Array<number>,
  // so poses survive JSON round-trips intact.
  //
  // Each save also captures a small JPEG thumbnail straight off the live
  // canvas, so the bookmark list reads like a contact sheet instead of
  // names alone. Dual mirror like the Layers session: localStorage
  // (instant, per browser) + a server row /api/jobs/:id/camera-bookmarks
  // (immediate PUT — saves are discrete clicks, nothing to debounce)
  // so saved views follow the JOB across browsers and devices.
  const camBookmarkKey = (id: string) => `cryoflow.mol-camera-bookmarks:${id}`;
  /** the optical half of a saved view — a pose without its contour/slice/
   *  clip brings you back to the right angle looking at the WRONG
   *  threshold; "fly back" should mean the whole picture */
  type BookmarkView = {
    sigma: number;
    sign: 1 | -1;
    slice: { on: boolean; axis: SliceAxis; pos: number };
    clip: {
      on: boolean;
      x: number;
      y: number;
      z: number;
      invert: boolean;
      /** t260 — the anchored box rides along when the view was saved in
       *  box mode; absent (old bookmarks) restores in slider language */
      box?: { lo: [number, number, number]; hi: [number, number, number] } | null;
    };
    /** t279 — the tri-planar focus point (the ortho browser's three plane
     *  positions at save time); absent (old bookmarks, or no ortho world
     *  open when the view was saved) restores the tiles untouched */
    focus?: { x: number; y: number; z: number };
    /** t661 — the oblique 3D cut (the ortho block's ✂ mirror); present
     *  only when the cut was ON at save time. Absent restores the live
     *  cut untouched — a view saved before the cut existed never promised
     *  one, and switching nothing is the honest fly-back for it.
     *  t1129 — `sheet` rides INSIDE the cut (the face only ever exists
     *  with its plane): an explicit true revives the density sheet, every
     *  other shape restores off (legacy views never promised a face). */
    oblique?: { on: boolean; theta: number; phi: number; offset: number; invert: boolean; sheet?: boolean };
  };
  type CamBookmark = { id: string; name: string; ts: number; thumb?: string; snapshot: Record<string, unknown>; view?: BookmarkView };
  // t279 — the ortho browser's tri-planar focus point, as last reported
  // over ORTHO_FOCUS_EVENT. A ref, not state: the bookmark capture reads
  // "what the screen shows right now" and the embed must not re-render
  // every time the 2D panel scrubs. Absent = no ortho world yet (no map
  // open, or a .mrcs stack) — the saved view simply carries no focus.
  const orthoFocusRef = useRef<{ x: number; y: number; z: number } | null>(null);
  useEffect(() => {
    const onOrthoFocus = (e: Event) => {
      const d = (e as CustomEvent<Partial<{ x: number; y: number; z: number }>>).detail;
      if (!d || typeof d !== "object") return;
      const n = (v: unknown) =>
        typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : undefined;
      const x = n(d.x);
      const y = n(d.y);
      const z = n(d.z);
      if (x === undefined || y === undefined || z === undefined) return;
      orthoFocusRef.current = { x, y, z };
    };
    window.addEventListener(ORTHO_FOCUS_EVENT, onOrthoFocus);
    return () => window.removeEventListener(ORTHO_FOCUS_EVENT, onOrthoFocus);
  }, []);
  const [bookmarks, setBookmarks] = useState<CamBookmark[]>([]);
  const [bookmarkName, setBookmarkName] = useState("");
  // inline rename — the pencil swaps the row's name span for an input;
  // commit lives in onBlur (Enter just blurs) so there is exactly ONE
  // commit path and Esc marks the cancel flag before the same blur fires
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const renameCancelRef = useRef(false);
  // t788 — a deleted or renamed row hands the keyboard to its neighbor, never to body.
  const pendingFocusRef = useRef<{ idx: number } | null>(null);
  const bmListRef = useRef<HTMLDivElement | null>(null);
  // import preview dialog — files are parsed up front and shown as a
  // checklist (thumb / name / optics chips / pose-only badge) instead of
  // being merged sight unseen. Sources are MIXABLE: several JSON files and
  // several sibling jobs can pile into one dialog, grouped per source, and
  // one confirm merges the ticks. `picked` lives inside the same state
  // object so functional updates chain safely across a multi-file loop
  // (two appends in one tick never read a stale pick set).
  const [importPreview, setImportPreview] = useState<{
    sources: Array<{ kind: "file" | "job"; label: string; entries: CamBookmark[]; rawCount: number }>;
    picked: Set<number>;
  } | null>(null);
  // cross-job source — pull views straight from a sibling job's saved list
  // (same preview pipeline as the file import, just a different source;
  // counts are fetched lazily when the section opens — 8 tiny JSON GETs
  // only ever happen on explicit click, never on popover hover)
  const allJobs = useWorkflowStore((s) => s.jobs);
  // t822 — the share link carries the job's home project as the jump hint
  // (the wall's cross-project dialect needs it to switch before it lands)
  const activeProjectId = useWorkflowStore((s) => s.project?.id);
  const [fromJobOpen, setFromJobOpen] = useState(false);
  const [fromJobState, setFromJobState] = useState<"idle" | "loading">("idle");
  const [fromJobList, setFromJobList] = useState<
    Array<{ id: string; name: string; status: string; count: number }> // count -1 = that job's row could not be read
  >([]);
  // in-dialog "add from job" picker — the dialog is modal, so it carries
  // its own job-list section (sharing the popover's fromJobList state)
  const [addJobOpen, setAddJobOpen] = useState(false);
  // restore guard: a slow server response must never clobber a bookmark
  // the user saved while the fetch was in flight
  const bookmarkDirtyRef = useRef(false);
  // synchronous mirror of the list — rapid mutations (two X clicks in one
  // render frame) read stale closure state otherwise, and the last PUT
  // would resurrect the entry the first click deleted
  const bookmarksRef = useRef<CamBookmark[]>([]);
  // t675 — the writer's side of the fourth ear (the listener below). Every
  // local commit bumps the mutation counter, and every queued PUT holds the
  // busy gate up until its fetch settles (the broadcast rides the chain
  // tail, so a listener event arriving while the gate is up means our own
  // chain is mid-flight). putFailed remembers the offline posture: when a
  // PUT fails, the LOCAL copy holds the truth (putBookmarkSession's
  // contract) and a fresh server read must not clobber it.
  const bookmarkMutRef = useRef(0);
  const putBusyRef = useRef(0);
  const putFailedRef = useRef(false);

  const cleanBookmarks = (parsed: unknown): CamBookmark[] =>
    Array.isArray(parsed)
      ? parsed
          .filter(
            (b): b is CamBookmark =>
              !!b &&
              typeof b === "object" &&
              typeof (b as CamBookmark).id === "string" &&
              typeof (b as CamBookmark).name === "string" &&
              typeof (b as CamBookmark).ts === "number" &&
              !!(b as CamBookmark).snapshot,
          )
          .slice(0, 8)
      : [];

  useEffect(() => {
    if (phase !== "ready") return;
    let local: CamBookmark[] = [];
    try {
      local = cleanBookmarkList(JSON.parse(localStorage.getItem(camBookmarkKey(jobId)) ?? "[]"));
    } catch {
      local = []; // private mode / corrupt entry — start empty
    }
    // the SERVER list wins when it has entries — it follows the job
    // across browsers and devices (same semantics as the Layers session);
    // 2.5 s cap so a stalled request never delays the bookmark menu
    void (async () => {
      let server: CamBookmark[] = [];
      try {
        const ctl = new AbortController();
        const timer = window.setTimeout(() => ctl.abort(), 2500);
        const r = await fetch(`/api/jobs/${jobId}/camera-bookmarks`, { signal: ctl.signal });
        window.clearTimeout(timer);
        if (r.ok) {
          const j = await r.json();
          server = cleanBookmarkList(j?.bookmarks);
        }
      } catch {
        /* offline / timeout — the local copy restores the views */
      }
      if (bookmarkDirtyRef.current) return; // user saved during the fetch
      const restored = server.length > 0 && server.length !== local.length;
      const applied = server.length > 0 ? server : local;
      bookmarksRef.current = applied;
      setBookmarks(applied);
      // re-seed the local mirror from the server list — without this the
      // next save/delete would PUT a list that silently lost the synced
      // entries whenever this browser had never seen them
      if (server.length > 0) {
        try {
          localStorage.setItem(camBookmarkKey(jobId), JSON.stringify(server));
        } catch {
          /* private mode — session-local list still works */
        }
      }
      if (restored) {
        toast({
          title: `Restored ${server.length} view bookmark${server.length > 1 ? "s" : ""}`,
          description: "Saved views for this job, synced from its last visit.",
        });
      }
      // dashboard gallery deep-link: a saved view clicked on the dashboard
      // lands here — the viewer is up and the list has loaded, so fly to
      // that view once and clear the request (one-shot by design; a view
      // deleted in the meantime reports honestly instead of no-op'ing).
      // t669 — the door must ALWAYS speak: only the PARSE gets the wide
      // catch (a malformed entry is ignorable noise). Once the request is
      // consumed, every exit owes a verdict — restore, honest not-found,
      // or an honest could-not-restore. Silence after consumption is the
      // one dishonest exit this door exists to prevent (observed live:
      // a dead fetch made the local mirror answer, a molstar internal
      // threw mid-restore, and the pending vanished without a word).
      let pending: { jobId?: string; bookmarkId?: string } | null = null;
      try {
        pending = JSON.parse(
          sessionStorage.getItem(PENDING_VIEW_KEY) ?? "null"
        ) as { jobId?: string; bookmarkId?: string } | null;
      } catch {
        pending = null; // malformed pending entry — ignore, the wall stays usable
      }
      if (pending && pending.jobId === jobId && typeof pending.bookmarkId === "string") {
        sessionStorage.removeItem(PENDING_VIEW_KEY);
        const target = applied.find((b) => b.id === pending.bookmarkId);
        if (!target) {
          toast({
            title: "Saved view not found",
            description:
              "It may have been deleted, or its server copy could not be read just now.",
          });
        } else {
          try {
            restoreBookmarkRef.current(target);
            toast({
              title: `View “${target.name}” restored`,
              description: "Jumped here from the dashboard gallery.",
            });
          } catch {
            toast({
              title: "Saved view could not be restored",
              description: `“${target.name}” is on the shelf, but the viewer could not fly to it just now.`,
            });
          }
        }
      }
      // t822 — the shareable link's landing: a pose that traveled inside
      // the URL. One-shot on the MATCHING job (a mismatched viewer leaves
      // the payload staged — the share survives until the right viewer
      // opens; malformed payloads never reach here, the boot consumer
      // bounced them). The pose applies as a GUEST — no bookmark row is
      // created; this door's Save keeps it like any other view.
      let shareRaw: string | null = null;
      try {
        shareRaw = sessionStorage.getItem(PENDING_SHARE_KEY);
      } catch {
        shareRaw = null;
      }
      if (shareRaw && shareRaw !== "null") {
        const share = decodeSharePayload(shareRaw);
        if (share && share.jobId === jobId) {
          sessionStorage.removeItem(PENDING_SHARE_KEY);
          try {
            restoreBookmarkRef.current({
              id: "shared-view",
              name: share.name,
              ts: Date.now(),
              snapshot: share.snapshot,
              view: share.view as BookmarkView | undefined,
            });
            // t823 — the toast's words grow a hand: "Save here" is now a
            // BUTTON on the toast itself. The action rides saveSharedRef
            // (the restoreBookmarkRef handle pattern — the consume block
            // stays row-free: the guest law's negative pin holds even
            // with the shortcut present; the link still births no row —
            // the recipient's explicit click does).
            toast({
              title: "Shared view restored",
              description: `“${share.name}” arrived inside the link — jump away, or Save here to keep it.`,
              action: (
                <button
                  type="button"
                  onClick={() => saveSharedRef.current?.(share)}
                  className="mt-1 inline-flex h-7 shrink-0 self-center items-center gap-1 whitespace-nowrap rounded-md border border-primary/40 bg-primary/10 px-2 text-[11px] font-medium text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  <Bookmark className="size-3" />
                  Save this view
                </button>
              ),
            });
          } catch {
            toast({
              title: "Shared view could not be restored",
              description: "The link's payload read fine, but the viewer could not fly to it just now.",
            });
          }
        }
        // a mismatched or undecodable share stays staged — it may belong
        // to a viewer this session has not opened yet (the boot consumer
        // already bounced malformed payloads; an undecodable stale entry
        // simply waits and harms nothing)
      }
    })();
  }, [phase, jobId]);

  /** PUT ordering: N rapid deletes fire N PUTs whose snapshots are taken in
   *  order, but the requests themselves run concurrently and can COMMIT out
   *  of order — a stale longer list then wins the upsert and resurrects
   *  rows (observed live: a delete-all of 8 left one survivor on the server
   *  while every mirror held []). Serialize every PUT through a chain so
   *  the server always observes the sequence the user produced. The chain
   *  never rejects, so one failed request cannot poison the next. */
  const putChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const putBookmarkSession = (list: CamBookmark[]) => {
    const go = async () => {
      // t675 — the busy gate rises at queue time (go's body runs
      // synchronously up to the first await) and falls only after THIS
      // fetch settles, so a broadcast fired on the chain's tail always
      // observes the gate already down for its own write — the listener
      // reads only when no queued write is still in flight.
      putBusyRef.current += 1;
      try {
        await putChainRef.current;
        await fetch(`/api/jobs/${jobId}/camera-bookmarks`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookmarks: list.map(({ id, name, ts, thumb, view, snapshot }) => ({ id, name, ts, thumb, view, snapshot })),
          }),
          keepalive: true,
        });
        putFailedRef.current = false;
      } catch {
        // offline / dev server restarting — the local copy still holds it
        putFailedRef.current = true;
      } finally {
        putBusyRef.current -= 1;
      }
    };
    // t671 — the chain is now a RETURNED promise: the broadcast rides its
    // tail (a dispatch fired mid-flight races the write and pins a stale
    // snapshot under a fresh fetchedAt). The chain still swallows network
    // errors (the local copy holds the truth offline) — the broadcast on
    // its tail says "the browser's bookmark state moved", and every
    // listener answers with its own fresh read of whatever the server
    // holds at that moment.
    putChainRef.current = go();
    return putChainRef.current;
  };

  /** single mutation path — state, synchronous mirror, localStorage and
   *  the server row all move together, so N rapid clicks can never disagree */
  const commitBookmarks = (next: CamBookmark[]) => {
    bookmarkDirtyRef.current = true;
    bookmarkMutRef.current += 1;
    bookmarksRef.current = next;
    setBookmarks(next);
    try {
      localStorage.setItem(camBookmarkKey(jobId), JSON.stringify(next));
    } catch {
      /* private mode — the session-local list still works */
    }
    // t671 — the THIRD mouth speaks. save/update/remove all ride this one
    // path, so every bookmark mutation broadcasts: the dashboard wall (whose
    // jobCount trigger never fires for bookmarks) re-reads the route, and
    // the palette's cache re-reads via its own listener — the next open
    // shows the truth even inside its 30s TTL window. The event carries no
    // payload on purpose: each surface trusts only its own fresh read (the
    // t670 two-mouth symmetry, now three). AND the broadcast rides the PUT
    // chain's tail, not this synchronous moment — a dispatch fired while
    // the PUT is still in flight lets the listeners' fresh reads RACE the
    // write and pin a stale snapshot under a fresh fetchedAt (the second
    // flight paid for this: the palette opened to three rows the viewer
    // had just outgrown, and to four it had just deleted). The wall's own
    // poll-until-N hid the race; the palette's single read exposed it.
    void putBookmarkSession(next).then(() => {
      window.dispatchEvent(new CustomEvent(SAVED_VIEWS_CHANGED_EVENT));
    });
  };

  // t675 — the FOURTH EAR. The embed is the managing mouth (its commits PUT
  // the full list), but t674 made the aggregate mouths full managers too:
  // the wall's pencil and the palette's trio slot can now rename or delete
  // a view of the job THIS viewer is showing. Until now the embed never
  // heard the family broadcast — its list (and bookmarksRef, the source
  // every commit PUTs wholesale) went stale, and the stale copy had teeth:
  // the next quick-save would PUT the foreign-deleted row right back
  // (resurrection by full-list upsert). So the writer learns to listen —
  // with a writer's guards, because a fresh read landing on a writer must
  // respect the writes it lands on:
  //  • the busy gate — while our own PUT chain has a write in flight, an
  //    intermediate read would clobber state that already reflects the
  //    queued commits; each commit broadcasts on the chain's tail, so the
  //    LAST one re-reads the truth (the chain serializes, the ear waits);
  //  • the offline posture — while the last local PUT failed, the LOCAL
  //    copy holds the truth (putBookmarkSession's contract); reading the
  //    server now could resurrect nothing but would bury a live local
  //    mutation. The next successful PUT re-opens the door;
  //  • the mid-read commit guard — a local commit landing while the read
  //    is in flight discards the read (its own broadcast re-reads);
  //  • the trailing re-read — an event arriving mid-read arms exactly one
  //    more read (the deduplicated read may have started before the second
  //    write committed).
  // The event carries no payload on purpose: the embed reads its OWN route,
  // the same doctrine as the wall and the palette reading theirs.
  useEffect(() => {
    if (phase !== "ready") return;
    let alive = true;
    let reading = false;
    let trailing = false;
    const readFresh = () => {
      reading = true;
      const mutsAtStart = bookmarkMutRef.current;
      void (async () => {
        try {
          const r = await fetch(`/api/jobs/${jobId}/camera-bookmarks`);
          if (r.ok) {
            const j = await r.json();
            const server = cleanBookmarkList(j?.bookmarks);
            // a local commit landed mid-read — the list it read is already
            // behind the mirror; that commit's broadcast re-reads the truth
            if (alive && bookmarkMutRef.current === mutsAtStart) {
              bookmarksRef.current = server;
              setBookmarks(server);
              try {
                localStorage.setItem(camBookmarkKey(jobId), JSON.stringify(server));
              } catch {
                /* private mode — session-local list still works */
              }
            }
          }
        } catch {
          /* offline / restarting — the local copy holds the truth */
        } finally {
          reading = false;
          if (trailing && alive) {
            trailing = false;
            if (putBusyRef.current === 0 && !putFailedRef.current) readFresh();
          }
        }
      })();
    };
    const onSavedViewsChanged = () => {
      if (putBusyRef.current > 0) return; // our own chain is mid-flight — its last tail re-reads
      if (putFailedRef.current) return; // offline posture: the local copy holds the truth
      if (reading) {
        trailing = true;
        return;
      }
      readFresh();
    };
    window.addEventListener(SAVED_VIEWS_CHANGED_EVENT, onSavedViewsChanged);
    return () => {
      alive = false;
      window.removeEventListener(SAVED_VIEWS_CHANGED_EVENT, onSavedViewsChanged);
    };
  }, [phase, jobId]);

  const removeBookmark = (id: string) => {
    // t788 — focus continuity: record the doomed row's index BEFORE the
    // commit, so the handoff effect can land the keyboard on the neighbor.
    const idx = bookmarksRef.current.findIndex((x) => x.id === id);
    pendingFocusRef.current = { idx };
    if (renamingId === id) setRenamingId(null); // deleting the renaming row drops its editor
    commitBookmarks(bookmarksRef.current.filter((x) => x.id !== id));
  };

  /** small JPEG snapshot of the current frame for the bookmark list —
   *  a contact sheet beats names alone when you saved 8 angles. Composited
   *  over the viewer surface color (the GL canvas runs with alpha),
   *  downscaled to a 112-px-wide thumb that costs ~3 KB. */
  const captureBookmarkThumb = (): string | undefined => {
    const c3d = pluginRef.current?.canvas3d;
    const src =
      (c3d?.webgl?.gl?.canvas as HTMLCanvasElement | undefined) ??
      containerRef.current?.querySelector("canvas") ??
      null;
    const host = containerRef.current?.parentElement ?? containerRef.current;
    if (!src || !src.width || !src.height || !host) return undefined;
    try {
      const W = 112;
      const H = Math.max(1, Math.round((src.height / src.width) * W));
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d");
      if (!ctx) return undefined;
      const bgRaw = getComputedStyle(host).backgroundColor;
      ctx.fillStyle = bgRaw && bgRaw !== "rgba(0, 0, 0, 0)" && bgRaw !== "transparent" ? bgRaw : "#09090b";
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(src, 0, 0, W, H);
      return c.toDataURL("image/jpeg", 0.72);
    } catch {
      return undefined; // tainted canvas / OOM — the name still saves
    }
  };

  /** freeze the optical state next to the pose — refs read live values,
   *  so this is always what the screen shows right now */
  const captureBookmarkView = (): BookmarkView => ({
    sigma: Math.round(sigmaRef.current * 100) / 100,
    sign: signRef.current,
    slice: { on: sliceStateRef.current.on, axis: sliceStateRef.current.axis, pos: sliceStateRef.current.pos },
    clip: {
      on: clipStateRef.current.on,
      x: clipStateRef.current.x,
      y: clipStateRef.current.y,
      z: clipStateRef.current.z,
      invert: clipStateRef.current.invert,
      box: clipStateRef.current.box,
    },
    // t279 — the ortho focus point rides along when the 2D browser has
    // reported one: a bookmark that flies the camera back to the right
    // angle and the right threshold should also land the three section
    // planes where the inspection was happening
    ...(orthoFocusRef.current ? { focus: { ...orthoFocusRef.current } } : {}),
    // t661 — the oblique 3D cut rides along when it was on: the saved
    // picture IS the cut surface, so fly-back means the plane too. t1129 —
    // the face rides inside the same detail (it only ever exists WITH the
    // cut, so the gate is the cut's own)
    ...(obliqueClipRef.current.on
      ? {
          oblique: {
            on: true,
            theta: obliqueClipRef.current.theta,
            phi: obliqueClipRef.current.phi,
            offset: obliqueClipRef.current.offset,
            invert: obliqueClipRef.current.invert,
            sheet: sheetStateRef.current.on,
          },
        }
      : {}),
  });

  /** gentle duplicate-name guard — saving/renaming to a name another view
   *  already uses is ALLOWED (names aren't unique keys; ids are), but the
   *  toast says so in amber so the user can disambiguate before the list
   *  grows two "Top view"s that are impossible to tell apart in the menu */
  const duplicateNameToast = (nm: string) =>
    toast({
      title: `A view named “${nm}” already exists`,
      description: "Saved anyway — consider a distinct name so the menu stays tell-apart.",
      className: "border-warning/40 bg-warning-50/95 text-warning-900 dark:border-warning/30 dark:bg-warning-950/80 dark:text-warning-100",
    });

  /** live duplicate check for the name field — amber ring + hint while
   *  typing, long before the save lands (the toast stays as the final
   *  safety net for the auto-name path) */
  const nameDupe =
    bookmarkName.trim().length > 0 &&
    bookmarks.some((x) => x.name.trim().toLowerCase() === bookmarkName.trim().toLowerCase());

  const saveBookmark = () => {
    const cam = pluginRef.current?.canvas3d?.camera;
    if (!cam) return;
    const snapshot = cam.getSnapshot() as unknown as Record<string, unknown>;
    const nm = (bookmarkName.trim() || `View ${bookmarks.length + 1}`).slice(0, 40);
    const dupe = bookmarksRef.current.some((x) => x.name.trim().toLowerCase() === nm.toLowerCase());
    const thumb = captureBookmarkThumb();
    commitBookmarks(
      [...bookmarksRef.current, { id: `bm-${Date.now()}`, name: nm, ts: Date.now(), thumb, snapshot, view: captureBookmarkView() }].slice(-8),
    );
    setBookmarkName("");
    if (dupe) duplicateNameToast(nm);
    else toast({ title: "View saved", description: `“${nm}” — jump back from the bookmark menu any time.` });
  };

  /** overwrite an existing bookmark with the CURRENT pose + optics —
   *  refining a saved view (nudge the angle, tweak σ, re-frame) shouldn't
   *  force a delete-recreate cycle and re-typing the name. id and name
   *  stay; everything the capture pipeline freezes gets refreshed. */
  const updateBookmark = (b: CamBookmark) => {
    const cam = pluginRef.current?.canvas3d?.camera;
    if (!cam) return;
    const snapshot = cam.getSnapshot() as unknown as Record<string, unknown>;
    const thumb = captureBookmarkThumb();
    commitBookmarks(
      bookmarksRef.current.map((x) =>
        x.id === b.id ? { ...x, ts: Date.now(), thumb, snapshot, view: captureBookmarkView() } : x,
      ),
    );
    toast({ title: "View updated", description: `“${b.name}” now points at the current pose & optics.` });
  };

  /** t821 — save-as-copy: variant exploration without the delete-recreate
   *  cycle. The copy freezes the SAVED pose & optics (b.snapshot / b.view —
   *  NOT the current canvas: the copy IS the view it copies, so jumping to
   *  it lands where the original stood; the nudge — slice, σ, clip —
   *  happens from there). The name takes the first free "(copy)" suffix
   *  (case-insensitive taken-set — never a silent same-name twin), and the
   *  door's cap of 8 refuses HONESTLY: the save path slices the oldest row
   *  silently, but a duplicate that promised a row and then ate someone
   *  else's would be a lie. Rides commitBookmarks — the t671 single mouth
   *  — so the wall and the palette hear it like every other mutation. */
  const duplicateBookmark = (b: CamBookmark) => {
    if (bookmarksRef.current.length >= 8) {
      toast({
        title: "The shelf is full",
        description: "The bookmark door holds 8 views — delete one to make room for a copy.",
      });
      return;
    }
    const base = b.name.trim().slice(0, 30); // headroom: " (copy 99)" fits the 40 cap
    const taken = new Set(bookmarksRef.current.map((x) => x.name.trim().toLowerCase()));
    let nm = `${base} (copy)`;
    for (let n = 2; taken.has(nm.toLowerCase()); n += 1) nm = `${base} (copy ${n})`;
    commitBookmarks([
      ...bookmarksRef.current,
      { id: `bm-${Date.now()}`, name: nm, ts: Date.now(), thumb: b.thumb, snapshot: b.snapshot, view: b.view },
    ]);
    toast({
      title: "Copy saved",
      description: `“${b.name}” → “${nm}” — the copy points at the same pose & optics.`,
    });
  };

  /** t823 — ONE mouth for every "copy view link" gesture (the t671
   *  doctrine applied to the share family): the door's current-pose
   *  share and the row's saved-pose share both ride this path, so the
   *  URL budget is checked before the clipboard is touched, the
   *  oversized refusal and the clipboard-deny speak, and the toast
   *  always NAMES what travels — one law, one wording, no drift. */
  const copyLinkFor = async (
    name: string,
    snapshot: Record<string, unknown>,
    view: Record<string, unknown> | undefined,
  ) => {
    const payload = encodeSharePayload({
      jobId,
      projectId: activeProjectId ?? null,
      name,
      snapshot,
      view,
    });
    if (payload.length > SHARE_PAYLOAD_MAX) {
      toast({
        title: "This view is too large to share as a link",
        description: "The pose payload exceeds the URL budget — export the views to a file instead.",
      });
      return;
    }
    const url = `${window.location.origin}/?view=${payload}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({
        title: "View link copied",
        description: `“${name}” travels inside the URL — anyone opening it lands on this exact pose & optics — no account, no setup.`,
      });
    } catch {
      toast({
        title: "Could not reach the clipboard",
        description: "The browser denied clipboard access — the share needs a manual copy this time.",
      });
    }
  };

  /** t823 — the row's share: a link that carries THIS row's SAVED pose
   *  & optics (b.snapshot / b.view — the t821 freeze law reaching the
   *  URL: the link IS the view it shares, not wherever the canvas has
   *  drifted since), with the row's own name riding the payload — the
   *  recipient's restore toast and saved row both speak it. */
  const copyRowViewLink = (b: CamBookmark) => {
    void copyLinkFor(b.name, b.snapshot, b.view as unknown as Record<string, unknown> | undefined);
  };

  /** t822 — share what the canvas shows RIGHT NOW: the current pose +
   *  optics travel INSIDE the URL (self-contained — the recipient needs
   *  no account, no bookmark row, no sync; the landing stages the payload
   *  and the viewer applies it as a guest). t823 — the capture is all
   *  that remains here; the encode, the budget and the clipboard ride
   *  copyLinkFor, the one mouth. */
  const copyViewLink = async () => {
    const cam = pluginRef.current?.canvas3d?.camera;
    if (!cam) return;
    const snapshot = cam.getSnapshot() as unknown as Record<string, unknown>;
    const view = captureBookmarkView() as unknown as Record<string, unknown> | undefined;
    await copyLinkFor("Shared view", snapshot, view);
  };

  /** t823 — the share's save shortcut: the restore toast's action adopts
   *  the guest pose as a row. The bytes frozen are the SHARE's own (what
   *  arrived — not a re-capture of a canvas the recipient may have
   *  nudged), the cap of 8 refuses HONESTLY (the t821 law — a promise
   *  that would eat a neighbour's row is a lie), and a name collision
   *  speaks the door's amber honesty. Explicit consent is what makes
   *  this lawful: the guest law stands — the LINK itself never births a
   *  row; the recipient's click does. The thumb is captured at click
   *  time (a preview raster only — the row's jump target stays the
   *  arrived bytes). */
  const saveSharedView = (share: SharePayload) => {
    if (bookmarksRef.current.length >= 8) {
      toast({
        title: "The shelf is full",
        description: "The bookmark door holds 8 views — delete one to keep this shared view.",
      });
      return;
    }
    const nm = (share.name.trim() || "Shared view").slice(0, 40);
    const dupe = bookmarksRef.current.some((x) => x.name.trim().toLowerCase() === nm.toLowerCase());
    commitBookmarks([
      ...bookmarksRef.current,
      {
        id: `bm-${Date.now()}`,
        name: nm,
        ts: Date.now(),
        thumb: captureBookmarkThumb(),
        snapshot: share.snapshot,
        view: share.view as BookmarkView | undefined,
      },
    ]);
    if (dupe) duplicateNameToast(nm);
    else
      toast({
        title: "Shared view kept",
        description: `“${nm}” joined the shelf — jump back from the bookmark menu any time.`,
      });
  };
  // stable handle for the consume block above (the restore toast's action
  // fires long after the effect ran — the restoreBookmarkRef pattern)
  const saveSharedRef = useRef<(s: SharePayload) => void>(() => {});
  useEffect(() => {
    saveSharedRef.current = saveSharedView;
  });

  /** single commit path for the inline rename — runs from the input's blur
   *  (Enter blurs, Esc raises the cancel flag first), so rapid Enter+unmount
   *  can never double-commit or double-toast */
  const commitRename = () => {
    const id = renamingId;
    // t788 — every exit (commit, cancel, untouched) hands the keyboard back
    // to the row: the editor unmounts, and without the handoff focus falls
    // to body mid-popover.
    if (id) pendingFocusRef.current = { idx: bookmarksRef.current.findIndex((x) => x.id === id) };
    setRenamingId(null);
    if (!id || renameCancelRef.current) {
      renameCancelRef.current = false;
      return;
    }
    const nm = renameDraft.trim().slice(0, 40);
    const cur = bookmarksRef.current.find((x) => x.id === id);
    if (!nm || !cur || cur.name === nm) return; // empty or untouched — silent
    const dupe = bookmarksRef.current.some((x) => x.id !== id && x.name.trim().toLowerCase() === nm.toLowerCase());
    commitBookmarks(bookmarksRef.current.map((x) => (x.id === id ? { ...x, name: nm } : x)));
    if (dupe)
      duplicateNameToast(nm);
    else toast({ title: "View renamed", description: `“${cur.name}” is now “${nm}”.` });
  };

  const beginRename = (b: CamBookmark) => {
    setRenameDraft(b.name);
    setRenamingId(b.id);
  };

  // t788 — the handoff lands after the DOM commits: neighbor row first, name field when the list emptied.
  useEffect(() => {
    const pending = pendingFocusRef.current;
    if (!pending) return;
    pendingFocusRef.current = null;
    const rows = bmListRef.current?.querySelectorAll<HTMLDivElement>(":scope > div") ?? [];
    const row = pending.idx >= 0 ? rows[Math.min(pending.idx, rows.length - 1)] : undefined;
    const target = (row?.querySelector("button") as HTMLButtonElement | undefined)
      ?? bmListRef.current?.closest('[data-canvas-ui="camera-bookmarks"]')
        ?.querySelector<HTMLInputElement>("input[maxlength]");
    target?.focus();
  }, [bookmarks, renamingId]);

  /** the optical annotation trio — shared by bookmark rows and the import
   *  preview dialog (same language in both places) */
  const renderViewChips = (v: BookmarkView) => (
    // t679 — defensive reads: this renders whatever the read lane passed
    // (the lanes all sane-ify now, but the renderer is the last line —
    // a chip degrades, the tree does not)
    <span className="mt-0.5 flex flex-wrap items-center gap-1" aria-hidden="true">
      {typeof v.sigma === "number" && (
        <span className="rounded bg-muted/80 px-1 py-px font-mono text-[8px] font-medium tabular-nums text-muted-foreground">
          {v.sigma.toFixed(2)} σ
        </span>
      )}
      {v.slice && v.slice.on && (
        <span className="rounded bg-running/10 px-1 py-px font-mono text-[8px] font-medium tabular-nums text-running-700 dark:text-running-400">
          {/* t906 — the chip re-voices the stored fraction against the LIVE
              grid (the snapshot stays {axis, pos} — display-time voice) */}
          slice {voxelAnnotation(v.slice.pos, v.slice.axis, dimAlong(gridDims, v.slice.axis))}
        </span>
      )}
      {v.clip && v.clip.on && (
        <span className="rounded bg-warning/10 px-1 py-px font-mono text-[8px] font-medium tabular-nums text-warning-700 dark:text-warning-400">
          {v.clip.box
            ? // t260 — an anchored box isn't slider-speakable; the chip says
              // "box" and lets the restored panel's readout carry the numbers
              "clip box"
            : `clip${(["x", "y", "z"] as const)
                .filter((ax) => v.clip![ax] < 0.999)
                .map((ax) => ` ${ax.toUpperCase()} ${Math.round(v.clip![ax] * 100)}%`)
                .join("")}${v.clip.invert ? " · flip" : ""}`}
        </span>
      )}
      {v.focus && (
        // t280 — the tri-planar focus point joins the trio: a saved view
        // now shows WHERE the inspection happened, not only how the map
        // was cut. Cyan (the ortho panel's own hue) — the three plane
        // accents are taken. Legacy rows without focus stay chipless:
        // absent is honest, a guessed "50/50/50" is a lie.
        <span className="rounded bg-cyan-600/10 px-1 py-px font-mono text-[8px] font-medium tabular-nums text-cyan-700 dark:text-cyan-400">
          focus {Math.round(v.focus.x * 100)}/{Math.round(v.focus.y * 100)}/{Math.round(v.focus.z * 100)}%
        </span>
      )}
      {v.oblique?.on && (
        // t661/t907 — the oblique 3D cut joins the chips: the saved view
        // shows the surface was opened, at what plane AND at what depth
        // (the restore obeys the offset — the chip names it; the % is
        // the fraction the restore applies). Violet, the oblique
        // family's own hue since t556. No voxel depth here: a bookmark
        // survives remounts where the grid may load late — the % is the
        // stored fraction's own honest voice (the lib's boundary).
        <span className="rounded bg-violet-600/10 px-1 py-px font-mono text-[8px] font-medium tabular-nums text-violet-700 dark:text-violet-400">
          cut {v.oblique.theta}°·{v.oblique.phi}° · {obliqueOffsetPctVoice(v.oblique.offset)}{v.oblique.invert ? " · flip" : ""}
        </span>
      )}
    </span>
  );

  const restoreBookmark = (b: CamBookmark) => {
    const cam = pluginRef.current?.canvas3d?.camera;
    if (!cam) return;
    // eased 320 ms flight — the same "swing, don't teleport" language as
    // the axis presets
    cam.setState(b.snapshot as Parameters<typeof cam.setState>[0], 320);
    // optics ride along: contour σ (and sign) through the pumped state
    // setters, slice/clip through their intent appliers — each commit path
    // updates the on-screen sliders/panels so nothing fights the user
    const v = b.view;
    if (v) {
      if (Math.abs(sigmaRef.current - v.sigma) > 1e-6) setSigma(Math.min(10, Math.max(0.05, v.sigma)));
      if (signRef.current !== v.sign) setSign(v.sign);
      applySliceIntent({ on: v.slice.on, axis: v.slice.axis, pos: v.slice.pos });
      applyClipIntent({ on: v.clip.on, x: v.clip.x, y: v.clip.y, z: v.clip.z, invert: v.clip.invert, box: v.clip.box ?? null });
      // t279 — the focus point flies back too: the three ortho tiles adopt
      // the saved intersection through their own navigation channel (the
      // restore is a no-op whisper when no ortho panel is mounted)
      if (v.focus) {
        window.dispatchEvent(new CustomEvent(ORTHO_FOCUS_RESTORE_EVENT, { detail: { ...v.focus } }));
      }
      // t661 — the oblique cut flies back too (present-yet-off restores
      // off; absent leaves the live cut untouched — legacy views never
      // promised a cut)
      if (v.oblique) {
        applyObliqueClipIntent({
          on: v.oblique.on,
          theta: v.oblique.theta,
          phi: v.oblique.phi,
          offset: v.oblique.offset,
          invert: v.oblique.invert,
        });
        // t1129 — the face flies back INSIDE the cut's own branch: an
        // explicit true revives it, every other shape restores off (legacy
        // views never promised a face — the same honesty the cut's absent
        // field rides on)
        applySheetIntent({ on: v.oblique.sheet === true });
      }
    }
  };

  // stable handle for effects that fire before this definition runs (the
  // bookmark-load effect consumes the gallery's pending-view handoff above)
  const restoreBookmarkRef = useRef<(b: CamBookmark) => void>(() => {});
  useEffect(() => {
    restoreBookmarkRef.current = restoreBookmark;
  });

  /* ---------------- bookmark export / import --------------------------- */
  // The 8 saved views ARE work product — angles hunted down over minutes of
  // orbiting. Export copies them to a JSON file (per job), import merges a
  // file back in — so an inspection setup can move between jobs, browsers
  // or machines without re-flying every pose.
  const importInputRef = useRef<HTMLInputElement>(null);

  /** imported files are untrusted — a malformed view field would crash
   *  restoreBookmark mid-flight (v.slice.on on undefined); anything that
   *  fails the shape check degrades to a pose-only bookmark, which the
   *  legacy entries already established as a valid state */
  const saneImportedView = (v: unknown): BookmarkView | undefined => {
    if (!v || typeof v !== "object") return undefined;
    const o = v as BookmarkView;
    const num = (x: unknown) => typeof x === "number" && Number.isFinite(x);
    if (!num(o.sigma) || (o.sign !== 1 && o.sign !== -1)) return undefined;
    if (!o.slice || typeof o.slice.on !== "boolean") return undefined;
    if (o.slice.axis !== "X" && o.slice.axis !== "Y" && o.slice.axis !== "Z") return undefined;
    if (!num(o.slice.pos) || !o.clip || typeof o.clip.on !== "boolean") return undefined;
    if (!num(o.clip.x) || !num(o.clip.y) || !num(o.clip.z) || typeof o.clip.invert !== "boolean") return undefined;
    // t279 — focus stays optional (legacy files never carry it), but a
    // present-yet-malformed one must not poison restoreBookmark either
    if (o.focus !== undefined) {
      const f = o.focus as { x?: unknown; y?: unknown; z?: unknown } | null;
      if (!f || !num(f.x) || !num(f.y) || !num(f.z)) return undefined;
    }
    // t661 — oblique stays optional, but a present-yet-malformed one is
    // poison to restoreBookmark just the same (the focus precedent)
    if (o.oblique !== undefined) {
      const ob = o.oblique as {
        on?: unknown; theta?: unknown; phi?: unknown; offset?: unknown; invert?: unknown;
      } | null;
      if (
        !ob || typeof ob.on !== "boolean" || typeof ob.invert !== "boolean" ||
        !num(ob.theta) || !num(ob.phi) || !num(ob.offset)
      )
        return undefined;
    }
    return o;
  };

  /** t679 — the import lane's shape law, extended to EVERY read: a list
   *  that enters this component (localStorage mirror, server route, import
   *  file) is only as old as its oldest writer. An older build's mirror
   *  entry can carry a view shape this build's renderer and restorer both
   *  assume (v.slice.on crashed the whole tree, observed live by the t679
   *  probe). cleanBookmarks checks the entry's own shape; this pass makes
   *  the VIEW shape-current — anything unrecognizable degrades to a
   *  pose-only bookmark (the legacy state), the same verdict the import
   *  lane has always handed down. */
  const cleanBookmarkList = (parsed: unknown): CamBookmark[] =>
    cleanBookmarks(parsed).map((b) => ({ ...b, view: saneImportedView(b.view) }));

  const exportBookmarks = () => {
    if (bookmarksRef.current.length === 0) {
      toast({ title: "Nothing to export", description: "Save at least one view bookmark first." });
      return;
    }
    try {
      const payload = {
        format: "cryoflow-view-bookmarks",
        version: 1,
        exportedAt: new Date().toISOString(),
        jobId,
        bookmarks: bookmarksRef.current,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      downloadBlob(blob, `cryoflow-views-${jobId.slice(-6)}-${new Date().toISOString().slice(0, 10)}.json`);
      toast({ title: `Exported ${bookmarksRef.current.length} view${bookmarksRef.current.length > 1 ? "s" : ""}`, description: "JSON file — import it on any job to reuse the setup." });
    } catch {
      toast({ title: "Export failed", variant: "destructive" });
    }
  };

  /** close the dialog and reset the in-dialog "add source" affordances —
   *  every dismissal path (confirm / cancel / Esc / overlay) funnels here */
  const closeImport = () => {
    setImportPreview(null);
    setAddJobOpen(false);
  };

  /** pile one more source onto the open (or about-to-open) dialog and
   *  preselect whatever still fits — the free slots are claimed in file /
   *  click order, so the first source always wins capacity ties. Functional
   *  setState: appends from a multi-file loop chain correctly even when
   *  React batches them into one render pass. */
  const appendSource = (src: { kind: "file" | "job"; label: string; entries: CamBookmark[]; rawCount: number }) => {
    setImportPreview((prev) => {
      const sources = prev?.sources ?? [];
      const picked = prev?.picked ?? new Set<number>();
      const base = sources.reduce((a, s) => a + s.entries.length, 0);
      const room = Math.max(0, 8 - bookmarksRef.current.length - picked.size);
      const nextPicked = new Set(picked);
      for (let i = 0; i < Math.min(room, src.entries.length); i++) nextPicked.add(base + i);
      return { sources: [...sources, src], picked: nextPicked };
    });
  };

  /** MULTIPLE files at once — each readable file becomes its own grouped
   *  source in the same dialog; unreadable / viewless files are skipped and
   *  reported in one honest summary toast instead of blocking the batch. */
  const onImportFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = ""; // allow re-picking the same file later
    if (files.length === 0) return;
    let skipped = 0;
    for (const file of files) {
      try {
        const parsed: unknown = JSON.parse(await file.text());
        const raw = Array.isArray(parsed) ? parsed : (parsed as { bookmarks?: unknown })?.bookmarks;
        const rawCount = Array.isArray(raw) ? raw.length : 0;
        // shape filter + strict view validation up front — the dialog shows
        // exactly what would land (junk views already degraded to pose-only)
        const cleaned = cleanBookmarks(raw).map((b) => ({ ...b, view: saneImportedView(b.view) }));
        if (cleaned.length === 0) {
          skipped++;
          continue;
        }
        appendSource({ kind: "file", label: file.name, entries: cleaned, rawCount });
      } catch {
        skipped++;
      }
    }
    if (skipped > 0) {
      toast({
        title: `${skipped} of ${files.length} file${files.length === 1 ? "" : "s"} skipped`,
        description: "No importable views found — expected a CryoFlow view-bookmarks export.",
        variant: "destructive",
      });
    }
  };

  /** lazy count of the sibling jobs' saved views (one tiny GET each, capped
   *  at 8 jobs; a job whose row can't be read shows "?" and stays clickable
   *  — importFromJob will surface the honest error). Shared by the popover
   *  section and the in-dialog "add from job" list. Runs on explicit click
   *  only — never on hover. */
  const loadFromJobCounts = () => {
    const siblings = allJobs.filter((j) => j.id !== jobId).slice(0, 8);
    setFromJobList([]);
    if (siblings.length === 0) return; // empty-state row renders
    setFromJobState("loading");
    Promise.all(
      siblings.map(async (j) => {
        try {
          const r = await fetch(`/api/jobs/${j.id}/camera-bookmarks`, { signal: AbortSignal.timeout(6000) });
          const json = (await r.json().catch(() => null)) as { bookmarks?: unknown } | null;
          const n = Array.isArray(json?.bookmarks) ? json.bookmarks.length : 0;
          return { id: j.id, name: j.name, status: j.status, count: n };
        } catch {
          return { id: j.id, name: j.name, status: j.status, count: -1 };
        }
      }),
    ).then((rows) => {
      setFromJobList(rows);
      setFromJobState("idle");
    });
  };

  /** open/close the popover "from job" section */
  const toggleFromJob = () => {
    const next = !fromJobOpen;
    setFromJobOpen(next);
    if (!next) return;
    loadFromJobCounts();
  };

  /** open the in-dialog "add from job" picker — reuses the popover's list;
   *  when it was never loaded (dialog opened straight from a file pick)
   *  fire the counts fetch on demand */
  const openAddJob = () => {
    setAddJobOpen(true);
    if (fromJobList.length === 0 && fromJobState === "idle") loadFromJobCounts();
  };

  /** cross-job import: SAME sanitize → preview-dialog pipeline as the file
   *  import (cleanBookmarks + saneImportedView + capacity preselect), just
   *  sourced from another job's live server row instead of a JSON file.
   *  APPENDS to the open dialog when one is already up — mixing sources is
   *  the whole point — and opens it otherwise. */
  const importFromJob = async (other: { id: string; name: string }) => {
    try {
      const r = await fetch(`/api/jobs/${other.id}/camera-bookmarks`);
      const json = (await r.json().catch(() => null)) as { bookmarks?: unknown } | null;
      const raw = json?.bookmarks;
      const rawCount = Array.isArray(raw) ? raw.length : 0;
      const cleaned = cleanBookmarks(raw).map((b) => ({ ...b, view: saneImportedView(b.view) }));
      if (cleaned.length === 0) {
        toast({ title: "No views on that job", description: `“${other.name}” has no importable view bookmarks.`, variant: "destructive" });
        return;
      }
      appendSource({ kind: "job", label: other.name, entries: cleaned, rawCount });
      setFromJobOpen(false);
      setAddJobOpen(false);
    } catch {
      toast({ title: "Import failed", description: "That job's saved views could not be read.", variant: "destructive" });
    }
  };

  /** merge the checked entries — ids re-generated here (not at parse time)
   *  so re-opening the same file twice still lands distinct rows */
  const confirmImport = () => {
    if (!importPreview) return;
    const room = Math.max(0, 8 - bookmarksRef.current.length);
    const picked = importPreview.sources
      .flatMap((s) => s.entries)
      .filter((_, i) => importPreview.picked.has(i))
      .slice(0, room)
      .map((b, i) => ({ ...b, id: `bm-${Date.now()}-${i}` }));
    const srcCount = importPreview.sources.length;
    closeImport();
    if (picked.length === 0) return;
    commitBookmarks([...bookmarksRef.current, ...picked]);
    toast({
      title: `Imported ${picked.length} view${picked.length > 1 ? "s" : ""}${srcCount > 1 ? ` from ${srcCount} sources` : ""}`,
      description: "Fly back from the list any time.",
    });
  };

  /** checkbox toggle for the import preview — the UI prevents selecting
   *  beyond the free slots (checkbox disabled), confirmImport still slices
   *  as a last-resort guard */
  const togglePicked = (i: number) => {
    setImportPreview((prev) => {
      if (!prev) return prev;
      const next = new Set(prev.picked);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return { ...prev, picked: next };
    });
  };

  /** fill every free slot in source order (first source wins ties) */
  const selectAllPicked = () => {
    setImportPreview((prev) => {
      if (!prev) return prev;
      const room = Math.max(0, 8 - bookmarksRef.current.length);
      const next = new Set<number>();
      let idx = 0;
      for (const s of prev.sources) {
        for (let i = 0; i < s.entries.length; i++, idx++) {
          if (next.size < room) next.add(idx);
        }
      }
      return { ...prev, picked: next };
    });
  };

  /** untick everything — with room freed the locked rows re-enable live */
  const clearPicked = () => {
    setImportPreview((prev) => (prev ? { ...prev, picked: new Set<number>() } : prev));
  };

  /** tick the unpicked entries of ONE source, in entry order, claiming
   *  only the still-free slots (a capacity-starved source takes what fits;
   *  the header checkbox then reads indeterminate and its title says so —
   *  same honest accounting as the global Select all, scoped to a group) */
  const tickSource = (base: number, count: number) => {
    setImportPreview((prev) => {
      if (!prev) return prev;
      const next = new Set(prev.picked);
      let room = Math.max(0, 8 - bookmarksRef.current.length - next.size);
      for (let i = 0; i < count && room > 0; i++) {
        const idx = base + i;
        if (!next.has(idx)) {
          next.add(idx);
          room--;
        }
      }
      return { ...prev, picked: next };
    });
  };

  /** untick every entry of ONE source — freed slots re-enable locked rows
   *  of the other groups on the very next render */
  const untickSource = (base: number, count: number) => {
    setImportPreview((prev) => {
      if (!prev) return prev;
      const next = new Set(prev.picked);
      for (let i = 0; i < count; i++) next.delete(base + i);
      return { ...prev, picked: next };
    });
  };

  // sources flattened with their base index into the global pick set —
  // recomputed per render (≤5 sources × 8 rows, no memo warranted)
  const importGroups = importPreview
    ? (() => {
        let o = 0;
        return importPreview.sources.map((s) => {
          const base = o;
          o += s.entries.length;
          return { ...s, base };
        });
      })()
    : [];
  const importTotalEntries = importPreview?.sources.reduce((a, s) => a + s.entries.length, 0) ?? 0;
  const importTotalRaw = importPreview?.sources.reduce((a, s) => a + s.rawCount, 0) ?? 0;
  const importRoom = Math.max(0, 8 - bookmarks.length);
  // same full-ness signal the row checkboxes use — with the list full every
  // unpicked row is locked, which is what makes the per-source header
  // checkbox honest about what a click can still achieve
  const importFull = importPreview ? bookmarks.length + importPreview.picked.size >= 8 : false;

  /** the sibling-job picker rows, shared verbatim by the popover section
   *  and the in-dialog "add from job" panel (same lazy counts, same honest
   *  "?" for unreadable rows, same status dots) */
  const fromJobRows = () => (
    <>
      {fromJobState === "loading" ? (
        <p className="flex items-center gap-1.5 px-1 py-1.5 text-[10px] text-muted-foreground">
          <Loader2 className="size-3 animate-spin" />
          Checking saved views…
        </p>
      ) : fromJobList.length === 0 ? (
        <p className="px-1 py-1.5 text-[10px] leading-tight text-muted-foreground">
          No other jobs in this project yet — save views there first, or use a JSON file.
        </p>
      ) : (
        <div className="max-h-32 space-y-0.5 overflow-y-auto pr-0.5 nice-scroll">
          {fromJobList.map((j) => (
            <button
              key={j.id}
              type="button"
              disabled={j.count <= 0}
              onClick={() => void importFromJob(j)}
              title={
                j.count > 0
                  ? `Add ${j.count} view${j.count === 1 ? "" : "s"} from “${j.name}” to the import`
                  : j.count < 0
                    ? `“${j.name}” could not be read — click to retry the import anyway`
                    : "No saved views on this job"
              }
              className={cn(
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                "flex w-full items-center gap-1.5 rounded px-1 py-1 text-left transition-colors",
                j.count !== 0 ? "hover:bg-muted" : "cursor-default opacity-50",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  j.status === "completed" && "bg-success-500",
                  j.status === "running" && "animate-pulse bg-warning-500",
                  j.status === "failed" && "bg-danger",
                  j.status !== "completed" && j.status !== "running" && j.status !== "failed" && "bg-muted-foreground/40",
                )}
              />
              <span className="min-w-0 flex-1 truncate text-[10px] font-medium">{j.name}</span>
              <span className="shrink-0 font-mono text-[9px] tabular-nums text-muted-foreground">
                {j.count < 0 ? "?" : `${j.count} view${j.count === 1 ? "" : "s"}`}
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );

  /* ---------------- view capture (figure export) ---------------------- */

  // busy → spinner; done → emerald check for 1.8s so the click lands visibly
  // even when the download itself is instant
  const [shot, setShot] = useState<"idle" | "busy" | "done">("idle");

  /** one real frame at the (possibly new) canvas size: didDraw fires after
   *  the plugin's render pass (its BehaviorSubject replays the seed on
   *  subscribe — skipped); 400 ms fallback so a throttled background tab
   *  can never hang the caller. Shared by the still-figure boost and the
   *  turntable recording boost. */
  const awaitPluginRedraw = (plugin: NonNullable<typeof pluginRef.current>) =>
    new Promise<void>((res) => {
      const subject = plugin?.canvas3d?.didDraw;
      if (!subject?.subscribe) return res();
      let seeded = false;
      const sub = subject.subscribe(() => {
        if (!seeded) return;
        sub.unsubscribe();
        res();
      });
      seeded = true;
      setTimeout(res, 400);
    });

  // ---- export resolution (1× native / 2× supersampled / 3× print) -------
  // persisted per browser — a figure workflow is a habit, not a per-open
  // decision. The rate multiplies the backing-store pixelScale (capped so
  // dpr-2 + 3× can never demand an absurd framebuffer).
  const EXPORT_SCALES = [1, 2, 3] as const;
  const EXPORT_SCALE_KEY = "cryoflow.mol-export-scale";
  const EXPORT_SCALE_CAP = 6; // max total pixelScale (× dpr) we ever request
  const [exportScale, setExportScale] = useState<number>(2);
  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(EXPORT_SCALE_KEY));
      if ((EXPORT_SCALES as readonly number[]).includes(v)) setExportScale(v);
    } catch {
      /* private mode — default 2× stands */
    }
  }, []);
  const pickExportScale = (v: number) => {
    setExportScale(v);
    try {
      localStorage.setItem(EXPORT_SCALE_KEY, String(v));
    } catch {
      /* non-fatal */
    }
  };

  // ---- custom figure caption ------------------------------------------
  // Non-empty → the footer title becomes this text instead of the default
  // "CryoFlow — <map>". Publication captions are a per-figure habit, so it
  // persists per browser and follows every sink (download / clipboard).
  const CAPTION_KEY = "cryoflow.mol-figure-caption";
  const CAPTION_MAX = 120;
  const [caption, setCaption] = useState("");
  useEffect(() => {
    try {
      setCaption(localStorage.getItem(CAPTION_KEY) ?? "");
    } catch {
      /* private mode — default caption stands */
    }
  }, []);
  const editCaption = (v: string) => {
    setCaption(v);
    try {
      if (v.trim()) localStorage.setItem(CAPTION_KEY, v);
      else localStorage.removeItem(CAPTION_KEY);
    } catch {
      /* non-fatal */
    }
  };

  /** shared capture pipeline: supersample boost → compose → sink. The
   *  figure (plate + themed footer with annotations) is identical for both
   *  sinks — only where the PNG lands differs. */
  const runCapture = (mode: "download" | "copy") => {
    const plugin = pluginRef.current;
    // The onscreen canvas: Canvas3D does NOT expose `.canvas` directly —
    // the authoritative path is webgl.gl.canvas (GLRenderingContext.canvas
    // is the standard DOM backreference to the canvas molstar created the
    // context on). DOM query is the fallback for API drift.
    const c3d = plugin?.canvas3d;
    const glCanvas = c3d?.webgl?.gl?.canvas as HTMLCanvasElement | undefined;
    const canvas: HTMLCanvasElement | null =
      glCanvas ?? containerRef.current?.querySelector("canvas") ?? null;
    if (!canvas) {
      toast({
        title: "Nothing to capture yet",
        description: "The 3D view is still starting — try again in a moment.",
        variant: "destructive",
      });
      return;
    }
    setShot("busy");
    void (async () => {
      // ---- hi-res: briefly double the backing-store pixel scale so the
      // exported figure is supersampled even on dpr-1 displays (Task 30
      // leftover). canvas3dContext.setProps re-syncs the GL scale and
      // resizes the canvas synchronously; the redraw lands on the plugin's
      // rAF loop, so we await one real `didDraw` (the BehaviorSubject's seed
      // value is skipped) with a 400 ms fallback — a throttled background
      // tab can never hang the export. Restored in `finally`.
      const ctx = plugin?.canvas3dContext;
      const prevScale = ctx?.props?.pixelScale ?? 0;
      // chosen export rate: 1× captures as-is; 2×/3× raise the backing-store
      // pixelScale for the capture frame only (capped against absurd framebuffers)
      const mult = exportScale;
      const wantBoost = mult > 1 && !!ctx && prevScale > 0 && prevScale * mult <= EXPORT_SCALE_CAP;
      const prevW = canvas.width;
      let supersampled = false;
      if (wantBoost && ctx) {
        ctx.setProps({ pixelScale: prevScale * mult });
        await awaitPluginRedraw(plugin);
        supersampled = canvas.width > prevW * 1.2; // resize actually landed?
        if (!supersampled) ctx.setProps({ pixelScale: prevScale });
      }
      const sizeNote = `${mult > 1 ? ` · ${mult}× supersampled` : ""}`;
      // color legend for the Layers overlays — chip + label per map in the
      // figure footer, so multi-map figures are self-describing
      const figureLegend = overlays.map((o) => ({ color: o.color, label: o.name }));
      try {
        // composite plate background, theme-aware: the mol* canvas renders
        // opaque (renderer clear color) in practice, but if a future render
        // pipeline leaves alpha, the plate should match the viewer surface.
        // containerRef is the inner transparent host — its PARENT carries
        // bg-white dark:bg-zinc-950. Resolve through it; a transparent
        // computed value falls back to the theme's --background.
        const host = containerRef.current?.parentElement ?? containerRef.current;
        const bg = host ? getComputedStyle(host).backgroundColor : "";
        const plate = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" ? bg : "";
        // figure annotations: document HOW the map was cut — the same
        // slice/clip state the on-screen wireframe + sliders represent.
        // Clip axes still at 1 are uncropped and silently omitted.
        const st = sliceStateRef.current;
        const cp = clipStateRef.current;
        const ob = obliqueClipRef.current;
        const annotations: string[] = [];
        if (supersampled) annotations.push(`${mult}× supersampled`);
        // t906 — the slice annotation speaks the voxel address when the
        // grid is known (the fraction rides along in parens); the CLIP
        // annotation keeps its fraction language (the t905 boundary — a
        // clip box can be anchored/oblique, no single honest voxel axis)
        if (st.on) annotations.push(`slice ${voxelAnnotation(st.pos, st.axis, dimAlong(gridDimsRef.current, st.axis))}`);
        if (cp.on) {
          const axes = (["x", "y", "z"] as const)
            .filter((ax) => cp[ax] < 0.999)
            .map((ax) => `${ax.toUpperCase()} ${Math.round(cp[ax] * 100)}%`);
          if (axes.length) annotations.push(`clip ${axes.join(" ")}${cp.invert ? " · flip" : ""}`);
        }
        // t661/t907 — a figure cut open by the oblique plane says so:
        // the angles AND the position (the % re-mints the plane with
        // dims+angles, the depth is the address) — the same annotation
        // voice the 2D block's provenance chip family speaks
        if (ob.on) annotations.push(obliqueCutAnnotation(ob, obliqueSupportVox(gridDimsRef.current, ob.theta, ob.phi)));
        // t1129 — a face ON the cut plane is one new fact the figure must
        // confess (the address is the cut's own, already spoken)
        if (ob.on && sheetStateRef.current.on) annotations.push(OBLIQUE_SHEET_ANNOTATION);
        if (overlays.length) {
          annotations.push(`${overlays.length} overlay map${overlays.length > 1 ? "s" : ""}`);
        }
        const opts = {
          canvas,
          background: plate,
          mapName: name,
          caption,
          sigma,
          annotations,
          legend: figureLegend,
        };
        if (mode === "copy") {
          const res = await copyViewerPng(opts);
          toast({
            title: "Figure copied to clipboard",
            description: `${res.width}×${res.height} px${sizeNote} · ${fmtBytes(res.bytes)} — paste into slides, docs or chats`,
          });
        } else {
          const res = await exportViewerPng(opts);
          toast({
            title: "3D view exported",
            description: `${res.fileName} · ${res.width}×${res.height} px${sizeNote} · ${fmtBytes(res.bytes)}`,
          });
        }
        setShot("done");
        setTimeout(() => setShot("idle"), 1800);
      } catch (err) {
        // clipboard refusals (permission / unfocused window) degrade to a
        // download so the capture work is never wasted
        if (mode === "copy" && canCopyImageToClipboard()) {
          try {
            const res = await exportViewerPng({
              canvas,
              background: getComputedStyle(containerRef.current?.parentElement ?? containerRef.current ?? document.body).backgroundColor,
              mapName: name,
              caption,
              sigma,
              annotations: [],
              legend: figureLegend,
            });
            toast({
              title: "Clipboard refused — downloaded instead",
              description: `${res.fileName} · ${fmtBytes(res.bytes)}`,
            });
            setShot("done");
            setTimeout(() => setShot("idle"), 1800);
            return;
          } catch {
            /* fall through to the honest error */
          }
        }
        toast({
          title: mode === "copy" ? "Copy failed" : "Export failed",
          description: err instanceof Error ? err.message : "Unknown error while capturing the view.",
          variant: "destructive",
        });
        setShot("idle");
      } finally {
        if (supersampled && ctx) {
          ctx.setProps({ pixelScale: prevScale }); // on-screen scale back
          await awaitPluginRedraw(plugin);
        }
      }
    })();
  };

  const captureView = () => runCapture("download");

  /* ---------------- turntable video export ---------------------------- */

  // Records one full 360° camera rotation around the current view as a
  // WebM clip — the mol* built-in AnimateCameraSpin drives the camera (one
  // turn per duration, camera restored to the pre-spin view on finish) and
  // MediaRecorder captures a COMPOSITE canvas: every rAF the live WebGL
  // frame is drawn onto an offscreen canvas together with the same figure
  // footer the PNG export uses (title/caption + contour meta + overlay
  // legend), so videos are self-describing exactly like stills. The
  // footer content is snapshotted at record start — what you see when you
  // press record is what the clip is labeled with.
  const [spin, setSpin] = useState<"idle" | "recording">("idle");
  const [spinElapsed, setSpinElapsed] = useState(0);
  /** re-render tick for the speed highlight (the speed itself lives in a
   *  ref so `recordTurntable` always reads the latest choice) */
  const [, setSpinSpeedTick] = useState(0);
  const spinSpeedRef = useRef(8000);
  // the turn length is a habit, not a per-recording decision — remembered
  // across visits like the export scale and figure caption
  const SPIN_SPEED_KEY = "cryoflow.mol-turntable-speed";
  useEffect(() => {
    const v = Number(localStorage.getItem(SPIN_SPEED_KEY));
    if (v === 12000 || v === 8000 || v === 5000) {
      spinSpeedRef.current = v;
      setSpinSpeedTick((t) => t + 1);
    }
  }, []);

  const spinCancelRef = useRef(false);
  const spinRecRef = useRef<MediaRecorder | null>(null);
  const spinStreamRef = useRef<MediaStream | null>(null);
  /** recording resolution — 2× briefly raises the GL backing-store
   *  pixelScale for the whole recording (same mechanism as the still-figure
   *  boost), so the WebM itself is supersampled rather than upscaled.
   *  Persisted like the turn speed — output size is a habit, too. */
  const spinScaleRef = useRef(1);
  const [, setSpinScaleTick] = useState(0);
  const SPIN_SCALE_KEY = "cryoflow.mol-turntable-scale";
  useEffect(() => {
    const v = Number(localStorage.getItem(SPIN_SCALE_KEY));
    if (v === 1 || v === 2) {
      spinScaleRef.current = v;
      setSpinScaleTick((t) => t + 1);
    }
  }, []);
  /** also hand-rolled an animated GIF from the same composite plates —
   *  the WebM stays the archival artifact, the GIF is what slide decks
   *  and READMEs actually embed. Remembered like speed and size. */
  const gifOnRef = useRef(true);
  const [, setGifOnTick] = useState(0);
  const SPIN_GIF_KEY = "cryoflow.mol-turntable-gif";
  useEffect(() => {
    const v = localStorage.getItem(SPIN_GIF_KEY);
    if (v === "0" || v === "1") {
      gifOnRef.current = v === "1";
      setGifOnTick((t) => t + 1);
    }
  }, []);
  /** GIF encode progress while `spin` is still "recording" — the badge
   *  switches from the REC timer to "GIF n/m" for the encode tail */
  const [gifEnc, setGifEnc] = useState<{ done: number; total: number } | null>(null);
  /** component alive? (unmount during a recording discards silently) */
  const viewerAliveRef = useRef(true);
  useEffect(() => {
    viewerAliveRef.current = true;
    return () => {
      viewerAliveRef.current = false;
      // stop animation + recorder without saving — unmount mid-record
      spinCancelRef.current = true;
      try {
        if (spinRecRef.current && spinRecRef.current.state !== "inactive") spinRecRef.current.stop();
      } catch {
        /* best-effort */
      }
      spinStreamRef.current?.getTracks().forEach((t) => t.stop());
      const plugin = pluginRef.current;
      if (plugin?.managers?.animation?.isAnimating) void plugin.managers.animation.stop();
      // flush a pending overlay-session mirror immediately — closing the
      // viewer right after a tweak must not lose the last 900 ms of edits
      if (overlaySyncTimerRef.current) {
        window.clearTimeout(overlaySyncTimerRef.current);
        overlaySyncTimerRef.current = null;
        if (overlayLastPayloadRef.current.length) void putOverlaySession(overlayLastPayloadRef.current);
      }
    };
  }, []);

  const recordTurntable = (perTurnMs: number) => {
    const plugin = pluginRef.current;
    if (!plugin || spin === "recording") return;
    const c3d = plugin.canvas3d;
    const glCanvas = c3d?.webgl?.gl?.canvas as HTMLCanvasElement | undefined;
    const canvas: HTMLCanvasElement | null =
      glCanvas ?? containerRef.current?.querySelector("canvas") ?? null;
    if (
      !canvas ||
      typeof canvas.captureStream !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      toast({
        title: "Turntable recording unavailable",
        description: "This browser cannot record canvas video (MediaRecorder / captureStream missing).",
        variant: "destructive",
      });
      return;
    }
    const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) =>
      MediaRecorder.isTypeSupported(m),
    );
    if (!mime) {
      toast({
        title: "Turntable recording unavailable",
        description: "No supported WebM encoder found in this browser.",
        variant: "destructive",
      });
      return;
    }
    setSpin("recording");
    setSpinElapsed(0);
    spinCancelRef.current = false;
    void (async () => {
      // ---- resolution boost: raise the GL backing-store pixelScale for the
      // whole recording (2×) — every captured frame is supersampled, not
      // upscaled. Restored in `finally` (both the success and cancel paths).
      const ctx = plugin.canvas3dContext;
      const prevScale = ctx?.props?.pixelScale ?? 0;
      const mult = spinScaleRef.current;
      const wantBoost = mult > 1 && !!ctx && prevScale > 0 && prevScale * mult <= EXPORT_SCALE_CAP;
      const prevW = canvas.width;
      let supersampled = false;
      if (wantBoost && ctx) {
        ctx.setProps({ pixelScale: prevScale * mult });
        await awaitPluginRedraw(plugin);
        supersampled = canvas.width > prevW * 1.2;
        if (!supersampled) ctx.setProps({ pixelScale: prevScale });
      }

      // ---- composite canvas: live frame + figure footer (snapshot) -------
      // The footer is built once, from the state visible when Record was
      // pressed — same title/caption, contour σ, slice/clip annotations and
      // overlay legend the PNG figure pipeline would burn in.
      const st = sliceStateRef.current;
      const cp = clipStateRef.current;
      const ob = obliqueClipRef.current;
      const annotations: string[] = [];
      if (supersampled) annotations.push(`${mult}× supersampled`);
      // t906 — the same voxel voice as the PNG footer (the ref, not the
      // state: this builder runs at Record-press time)
      if (st.on) annotations.push(`slice ${voxelAnnotation(st.pos, st.axis, dimAlong(gridDimsRef.current, st.axis))}`);
      if (cp.on) {
        const axes = (["x", "y", "z"] as const)
          .filter((ax) => cp[ax] < 0.999)
          .map((ax) => `${ax.toUpperCase()} ${Math.round(cp[ax] * 100)}%`);
        if (axes.length) annotations.push(`clip ${axes.join(" ")}${cp.invert ? " · flip" : ""}`);
      }
      if (ob.on) annotations.push(obliqueCutAnnotation(ob, obliqueSupportVox(gridDimsRef.current, ob.theta, ob.phi)));
      if (ob.on && sheetStateRef.current.on) annotations.push(OBLIQUE_SHEET_ANNOTATION); // t1129 — the recorded figure confesses the face too
      if (overlays.length) {
        annotations.push(`${overlays.length} overlay map${overlays.length > 1 ? "s" : ""}`);
      }
      const figureLegend = overlays.map((o) => ({ color: o.color, label: o.name }));
      const { title, meta, sub } = figureTitleMeta({ mapName: name, caption, sigma, annotations });
      const host = containerRef.current?.parentElement ?? containerRef.current;
      const bgRaw = host ? getComputedStyle(host).backgroundColor : "";
      const bgColor =
        bgRaw && bgRaw !== "rgba(0, 0, 0, 0)" && bgRaw !== "transparent"
          ? bgRaw
          : getComputedStyle(document.body).getPropertyValue("--background").trim() || "#ffffff";
      const scale = canvas.width / Math.max(1, canvas.clientWidth || canvas.width);
      const footerH = figureFooterHeightPx(scale, figureLegend.length, sub.length);
      const composite = document.createElement("canvas");
      composite.width = canvas.width;
      composite.height = canvas.height + footerH;
      const cctx = composite.getContext("2d");
      if (!cctx) throw new Error("Canvas 2D context unavailable for the video footer.");

      // ---- GIF plate sampling: while the recorder eats the composite at
      // 30 fps, sample ≤90 evenly spaced plates scaled to GIF width for the
      // post-recording encode. ImageData keeps frames off the GPU (heap,
      // ~0.5 MB each at 480 px) so a 2× supersampled recording stays light.
      const GIF_W = 480;
      const GIF_MAX = 90;
      const gifWanted = gifOnRef.current;
      const gifFrames: ImageData[] = [];
      const gifInterval = perTurnMs / GIF_MAX;
      const gifScale = Math.min(1, GIF_W / Math.max(1, composite.width));
      const gifW = Math.max(2, Math.round(composite.width * gifScale));
      const gifH = Math.max(2, Math.round(composite.height * gifScale));
      const gifCanvas = gifWanted ? document.createElement("canvas") : null;
      if (gifCanvas) {
        gifCanvas.width = gifW;
        gifCanvas.height = gifH;
      }
      const gifCtx =
        gifCanvas?.getContext("2d", { willReadFrequently: true }) ?? null;
      let lastGifSample = -Infinity;

      // paint loop: one composite frame per rAF for as long as the recorder
      // is alive — captureStream(30) samples this canvas at a fixed 30 fps
      let painting = true;
      let paintRaf = 0;
      const paint = () => {
        if (!painting || !viewerAliveRef.current) return;
        cctx.fillStyle = bgColor;
        cctx.fillRect(0, 0, composite.width, canvas.height);
        cctx.drawImage(canvas, 0, 0);
        drawFigureFooter(cctx, {
          width: composite.width,
          plateHeight: canvas.height,
          footerH,
          scale,
          title,
          meta,
          sub,
          legend: figureLegend,
        });
        if (gifCtx) {
          const now = performance.now();
          if (now - lastGifSample >= gifInterval && gifFrames.length < GIF_MAX) {
            lastGifSample = now;
            gifCtx.drawImage(composite, 0, 0, gifW, gifH);
            gifFrames.push(gifCtx.getImageData(0, 0, gifW, gifH));
          }
        }
        paintRaf = requestAnimationFrame(paint);
      };
      paint();

      const stream = composite.captureStream(30);
      spinStreamRef.current = stream;
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 12_000_000 });
      spinRecRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      const stopped = new Promise<void>((res) => {
        rec.onstop = () => res();
      });
      rec.start();
      const t0 = Date.now();
      const elapsedTimer = window.setInterval(
        () => setSpinElapsed(Math.round((Date.now() - t0) / 1000)),
        500,
      );
      try {
        const { AnimateCameraSpin } = await import(
          "molstar/lib/mol-plugin-state/animation/built-in/camera-spin"
        );
        if (pluginRef.current !== plugin) return; // torn down mid-import
        await plugin.managers.animation.play(AnimateCameraSpin, {
          durationInMs: perTurnMs,
          speed: 1,
          axis: [0, -1, 0], // around the current view's up axis — a turntable
        });
        // one full turn: the animation auto-stops (and restores the camera
        // to the pre-spin view); hard deadline guards a stalled tick loop
        const deadline = perTurnMs + 5000;
        while (
          pluginRef.current === plugin &&
          !spinCancelRef.current &&
          plugin.managers.animation.isAnimating &&
          Date.now() - t0 < deadline
        ) {
          await new Promise((r) => setTimeout(r, 80));
        }
        // let the final frame land before the stream closes
        await new Promise((r) => setTimeout(r, 300));
      } finally {
        window.clearInterval(elapsedTimer);
        // stop the footer paint loop before tearing the stream down
        painting = false;
        if (paintRaf) cancelAnimationFrame(paintRaf);
        // restore the interactive pixelScale before anything else — the
        // user is back in the scene the moment the recorder winds down
        if (supersampled && ctx) {
          ctx.setProps({ pixelScale: prevScale });
          await awaitPluginRedraw(plugin);
        }
        try {
          if (pluginRef.current === plugin && plugin.managers.animation.isAnimating) {
            await plugin.managers.animation.stop();
          }
        } catch {
          /* cosmetic */
        }
        try {
          if (rec.state !== "inactive") rec.stop();
        } catch {
          /* best-effort */
        }
        await stopped;
        stream.getTracks().forEach((t) => t.stop());
        spinRecRef.current = null;
        spinStreamRef.current = null;
      }
      if (spinCancelRef.current) {
        if (viewerAliveRef.current) {
          toast({
            title: "Turntable recording discarded",
            description: "The partial clip was not saved — record again any time.",
          });
        }
      } else {
        const blob = new Blob(chunks, { type: mime });
        if (blob.size === 0) throw new Error("The recorder produced an empty clip.");
        const secs = Math.round(perTurnMs / 1000);
        // one shared timestamp so the .webm and its .gif sibling sort
        // together in Downloads
        const clipBase = `cryoflow-turntable-${viewerFileSlug(name)}-${viewerFileTimestamp()}`;
        const fileName = `${clipBase}.webm`;
        downloadBlob(blob, fileName);
        const sizeNote = supersampled ? ` · ${mult}× supersampled` : "";
        const footerNote = figureLegend.length
          ? `figure footer + ${figureLegend.length}-map legend burned in · `
          : caption?.trim()
            ? "figure footer (custom caption) burned in · "
            : "figure footer burned in · ";
        toast({
          title: "Turntable video exported",
          description: `${fileName} · one 360° loop (${secs}s @ 30 fps)${sizeNote} · ${footerNote}${fmtBytes(blob.size)}`,
        });
        // ---- animated GIF: the same plates the video was fed, encoded
        // per-frame at 256 colors. The delay derives from the ACTUAL plate
        // count (headless/throttled rAF can starve the sampler — 28 plates
        // instead of 90), so the loop always replays the turn at its true
        // pace instead of silently speeding it up. Runs AFTER the WebM is
        // safely on disk — a failed/skipped encode must never take the
        // video down with it.
        if (gifWanted && gifFrames.length >= 2 && viewerAliveRef.current) {
          const gifDelay = perTurnMs / gifFrames.length;
          setGifEnc({ done: 0, total: gifFrames.length });
          try {
            const gifBlob = await encodeGifFrames(gifFrames, gifDelay, {
              alive: () => viewerAliveRef.current && pluginRef.current === plugin,
              onProgress: (p) => {
                if (viewerAliveRef.current) setGifEnc({ done: p.done, total: p.total });
              },
            });
            if (viewerAliveRef.current && pluginRef.current === plugin) {
              downloadBlob(gifBlob, `${clipBase}.gif`);
              toast({
                title: "Turntable GIF exported",
                description: `${clipBase}.gif · ${gifFrames.length} frames × ${Math.round(gifDelay)} ms — replays the turn at true pace · ${fmtBytes(gifBlob.size)}`,
              });
            }
          } catch (err) {
            // gif-cancelled = viewer closed mid-encode — stay silent, same
            // contract as the discard-on-unmount path above
            if (
              viewerAliveRef.current &&
              !(err instanceof Error && err.message === "gif-cancelled")
            ) {
              toast({
                title: "GIF encode failed",
                description: err instanceof Error ? err.message : "Unknown GIF encoding error.",
                variant: "destructive",
              });
            }
          } finally {
            if (viewerAliveRef.current) setGifEnc(null);
          }
        }
      }
      if (viewerAliveRef.current) {
        setSpin("idle");
        setSpinElapsed(0);
      }
    })().catch((err) => {
      if (viewerAliveRef.current) {
        setSpin("idle");
        setSpinElapsed(0);
        toast({
          title: "Turntable recording failed",
          description: err instanceof Error ? err.message : "Unknown recording error.",
          variant: "destructive",
        });
      }
    });
  };

  /* ---------------- cross-section (volume slice) --------------------- */

  // Cross-section: a second VolumeRepresentation3D node on the SAME volume
  // data with the 'slice' type — a density-image plane through the box.
  // The slice shares the contour σ (it tracks the main slider) so the image
  // and the isosurface always agree on where "signal" starts.
  type SliceAxis = "X" | "Y" | "Z";
  const [sliceOn, setSliceOn] = useState(false);
  const [sliceAxis, setSliceAxis] = useState<SliceAxis>("Z");
  const [slicePos, setSlicePos] = useState(0.5);
  const sliceStateRef = useRef({ on: false, axis: "Z" as SliceAxis, pos: 0.5, sigma: 2, sign: 1 as 1 | -1 });
  const slicePending = useRef(false);
  // t1129 — the oblique cut's FACE (the density sheet ON the cut plane).
  // Declared with the slice family because the sheet IS a slice node (the
  // 'plane' mode of the same representation) and deleteAllSlices must know
  // its ref; the commit/pump live with the oblique block below (they speak
  // the cut's geometry). `sheetOn` is the PREFERENCE — it survives cut
  // cycles (re-cutting the same plane re-hangs the face); the NODE only
  // mounts while the cut is on, so the scene never shows a faceless plane
  // nor a planeless face.
  const [sheetOn, setSheetOn] = useState(false);
  const sheetStateRef = useRef({ on: false });
  const sheetRef = useRef<{ transform: { ref: string } } | null>(null);
  const sheetPending = useRef(false);
  // t1130 — the mesh face's geometry revision: every commitSheet builds a
  // new lattice; the rev bump is what the transform's update hook reads to
  // decide Unchanged vs Recreate (the params carry the geometry — the rev
  // is their fingerprint)
  const sheetRevRef = useRef(0);
  // t1131 — the face's LEGEND: the last commit's own key (sheetLegendOf on
  // the arrays the scene wears, null when the face retired or the lattice
  // kept nothing). pumpSheet announces it ONCE per settled pump over
  // OBLIQUE_SHEET_LEGEND_EVENT — the panel's strip can never disagree with
  // the face because it only ever reads what the face last WORE.
  const sheetLegendRef = useRef<SheetLegend | null>(null);
  // t1131 — the scrub debounce: a drag (the trace's 120ms words, the walk
  // dial's stops) storms the pump with plane moves; each is a full lattice
  // rebuild (56×56 trilinear samples + a state commit). The 2D tiles' own
  // law (PROBE_REFETCH_MS, the img chases the SETTLED pos) rides here as
  // the face's breath: a numbers-only scrub schedules the rebuild on a
  // trailing 180ms debounce — the newest plane wins, the build fires once
  // after the hand rests; toggles (the cut's or the face's own) stay
  // IMMEDIATE (a click must feel instant, the retirement law never waits).
  const SHEET_SCRUB_DEBOUNCE_MS = 180; // the PROBE_REFETCH_MS law's own breath
  const sheetDebounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      // unmount — never let a dying embed build a face for no one
      if (sheetDebounceTimer.current) clearTimeout(sheetDebounceTimer.current);
    },
    []
  );
  // t906 — the dim along the ACTIVE axis (null until the grid is mirrored):
  // every slice voice reads this one derivation, so the slider's address,
  // the aria text and the landscape's plane label can never disagree
  const sliceAxDim: number | null = gridDims ? dimAlong(gridDims, sliceAxis) : null;

  // Density landscape along the slice axis (t189) — mean density per
  // plane, served by /map-profile. One fetch per (map, axis) per viewer
  // session (the map does not change while watched); an axis switch
  // retires the old landscape immediately so the strip never shows the
  // wrong axis' mountains. Clicking the landscape jumps the plane.
  // t193: the cache key is MAP-QUALIFIED (path|axis) — the comment always
  // claimed (map, axis) semantics but the key was the bare axis, so an
  // overlay profile would have collided with the main map's terrain.
  // The contract and the key now agree; warm sessions remap for free.
  interface SliceProfile {
    bins: number[];
    min: number;
    max: number;
    native: number;
  }
  const [profile, setProfile] = useState<SliceProfile | null>(null);
  const [profileErr, setProfileErr] = useState(false);
  const profileCache = useRef(new Map<string, SliceProfile>());
  // All-axes overviews (t190): the two ghost landscapes under the main
  // strip. They share the per-axis cache — a ghost that later becomes the
  // active axis renders instantly, no refetch.
  const [showAllAxes, setShowAllAxes] = useState(false);
  // t209: the dialect learns to introduce itself — the profile panel can
  // TEACH its own vocabulary. Default closed: the instrument stays dense
  // for the fluent, and the lesson is opt-in for the newcomer (teaching
  // that forces itself open is a pop-up, not a legend).
  const [legendOpen, setLegendOpen] = useState(false);
  const [ghostMap, setGhostMap] = useState<Partial<Record<"x" | "y" | "z", SliceProfile>>>({});
  useEffect(() => {
    if (!sliceOn || !jobId || !path) return;
    const ax = sliceAxis.toLowerCase();
    const ck = `${path}|${ax}`;
    const hit = profileCache.current.get(ck);
    if (hit) {
      setProfile(hit);
      setProfileErr(false);
      return;
    }
    let alive = true;
    setProfile(null);
    setProfileErr(false);
    fetch(`/api/jobs/${jobId}/map-profile?path=${encodeURIComponent(path)}&axis=${ax}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => {
        if (!alive || !Array.isArray(d?.bins) || d.bins.length === 0) return;
        const entry: SliceProfile = {
          bins: d.bins as number[],
          min: Number(d.stats?.min ?? 0),
          max: Number(d.stats?.max ?? 1),
          native: Number(d.native ?? d.bins.length),
        };
        profileCache.current.set(ck, entry);
        setProfile(entry);
      })
      .catch(() => {
        if (alive) {
          setProfile(null);
          setProfileErr(true);
        }
      });
    return () => {
      alive = false;
    };
  }, [sliceOn, sliceAxis, jobId, path]);

  // Ghost landscapes: fetched once per axis when the XYZ toggle is on.
  useEffect(() => {
    if (!sliceOn || !showAllAxes || !jobId || !path) return;
    const active = sliceAxis.toLowerCase() as "x" | "y" | "z";
    const others = (["x", "y", "z"] as const).filter((a) => a !== active);
    let alive = true;
    for (const ax of others) {
      const ck = `${path}|${ax}`;
      const hit = profileCache.current.get(ck);
      if (hit) {
        setGhostMap((g) => (g[ax] ? g : { ...g, [ax]: hit }));
        continue;
      }
      fetch(`/api/jobs/${jobId}/map-profile?path=${encodeURIComponent(path)}&axis=${ax}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => {
          if (!alive || !Array.isArray(d?.bins) || d.bins.length === 0) return;
          const entry: SliceProfile = {
            bins: d.bins as number[],
            min: Number(d.stats?.min ?? 0),
            max: Number(d.stats?.max ?? 1),
            native: Number(d.native ?? d.bins.length),
          };
          profileCache.current.set(ck, entry);
          setGhostMap((g) => ({ ...g, [ax]: entry }));
        })
        .catch(() => {
          /* a ghost that cannot load stays a quiet skeleton — never blocks the active axis */
        });
    }
    return () => {
      alive = false;
    };
  }, [sliceOn, showAllAxes, sliceAxis, jobId, path]);

  // ---- overlay terrains (t193): comparison maps earn their own landscape --
  // Each overlay map draws its own mean-density line under the main strip,
  // color-matched to its Layers swatch — the half-map disagreement that QC
  // cares about becomes VISIBLE: where the terrains agree the density is
  // real, where they part ways is where the noise lives. The slice PLANE is
  // shared by design (one plane cuts every map); terrains align on the same
  // 0–100 fraction scale, so maps of different box sizes (64³ main vs 32³
  // half-maps) align by fraction, never by bin index. Each line SELF-SCALES
  // to its own map's stats — the shape is the signal, not the absolute ρ
  // (a masked map lives at different ρ than an unmasked one). The rows are
  // read-only instruments: the main strip keeps every interaction.
  const [overlayProfiles, setOverlayProfiles] = useState<Record<string, SliceProfile | null>>({});
  const overlayPathsKey = overlays.map((o) => o.path).join("\u0000");
  useEffect(() => {
    // retire first: an axis switch or a removed overlay must not leave a
    // stale terrain on the wall (t189's retirement doctrine, map dimension).
    // t195: the reset also fires for the EMPTY set — the old early return
    // skipped it, so overlayProfiles kept a removed map's terrain and the
    // QC report's retirement effect never fired (a summary speaking a
    // removed map survived its own removal).
    const wanted = sliceOn && jobId && overlayPathsKey ? overlayPathsKey.split("\u0000") : [];
    setOverlayProfiles(() => {
      const next: Record<string, SliceProfile | null> = {};
      for (const p of wanted) next[p] = null;
      return next;
    });
    if (!sliceOn || !jobId || wanted.length === 0) return;
    const ax = sliceAxis.toLowerCase();
    let alive = true;
    for (const op of wanted) {
      const ck = `${op}|${ax}`;
      const hit = profileCache.current.get(ck);
      if (hit) {
        setOverlayProfiles((s) => ({ ...s, [op]: hit }));
        continue;
      }
      fetch(`/api/jobs/${jobId}/map-profile?path=${encodeURIComponent(op)}&axis=${ax}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d) => {
          if (!alive || !Array.isArray(d?.bins) || d.bins.length === 0) return;
          const entry: SliceProfile = {
            bins: d.bins as number[],
            min: Number(d.stats?.min ?? 0),
            max: Number(d.stats?.max ?? 1),
            native: Number(d.native ?? d.bins.length),
          };
          profileCache.current.set(ck, entry);
          // "op in s" — a row removed mid-flight never resurrects
          setOverlayProfiles((s) => (op in s ? { ...s, [op]: entry } : s));
        })
        .catch(() => {
          /* an overlay whose terrain cannot load stays absent — never blocks the main strip */
        });
    }
    return () => {
      alive = false;
    };
  }, [sliceOn, sliceAxis, jobId, overlayPathsKey]);

  /* ---- profile export state (t191): the landscape's numbers can leave ----
   * ONE builder feeds clipboard + download + the data-csv observation
   * attribute; a NEW landscape (axis switch, refetch, first arrival)
   * retires the previous export — stale numbers must not survive into a
   * report. The CSV is a function of the landscape, not the playhead, so
   * scrubbing never retires it. t193: the export stays the MAIN map's
   * landscape — overlay terrains are visual instruments, and the report
   * contract (rows == the footer's bins count) does not grow rows. */
  const [profileExportNote, setProfileExportNote] = useState<string | null>(null);
  const [lastProfileCsv, setLastProfileCsv] = useState<string | null>(null);
  const profileNoteTimer = useRef<number | null>(null);
  useEffect(() => {
    setLastProfileCsv(null);
    setProfileExportNote(null);
  }, [profile]);
  useEffect(() => {
    return () => {
      if (profileNoteTimer.current) window.clearTimeout(profileNoteTimer.current);
    };
  }, []);
  const flashProfileNote = (text: string) => {
    setProfileExportNote(text);
    if (profileNoteTimer.current) window.clearTimeout(profileNoteTimer.current);
    profileNoteTimer.current = window.setTimeout(() => setProfileExportNote(null), 4000);
  };
  const exportProfileCsv = async (mode: "copy" | "download") => {
    if (!profile) return;
    const axis = sliceAxis.toLowerCase();
    const csv = buildProfileCsv(profile.bins, axis);
    setLastProfileCsv(csv);
    if (mode === "copy") {
      try {
        await navigator.clipboard.writeText(csv);
        flashProfileNote(`Copied ${profile.bins.length} bins to the clipboard`);
        return;
      } catch {
        // clipboard denied (headless, permissions, insecure context) —
        // the download is the honest fallback, and the receipt says so
      }
    }
    const fname = profileCsvFilename(axis);
    downloadText(fname, csv);
    flashProfileNote(`Downloaded ${fname}${mode === "copy" ? " (clipboard unavailable)" : ""}`);
  };

  /* ---- QC report export (t195): the landscape earns a human summary ----
   * ONE builder (buildProfileReport) feeds clipboard + download + the
   * data-md carrier attribute, cohabiting with data-csv on this
   * ALWAYS-ATTACHED group (t194's carrier doctrine). Retirement is a
   * function of what the report SPEAKS: a new main landscape (profile)
   * OR any change in the adopted comparison terrains (overlayProfiles —
   * adoption, removal, arrival, axis refetch) makes the old summary
   * stale, so the attribute is removed. Scrubbing (slicePos) is in
   * neither dependency on purpose: the report describes the landscape,
   * not the playhead. The CSV keeps its own narrower retirement — the
   * CSV speaks the main map only, so overlay churn must not retire it. */
  const [lastProfileReport, setLastProfileReport] = useState<string | null>(null);
  useEffect(() => {
    setLastProfileReport(null);
  }, [profile, overlayProfiles]);
  const exportProfileReport = async (mode: "copy" | "download") => {
    if (!profile) return;
    const axis = sliceAxis.toLowerCase();
    // the report speaks every comparison map that HAS a terrain; adopted
    // maps still measuring are counted honestly, never dropped silently
    const spoken: ReportOverlay[] = [];
    let pending = 0;
    for (const o of overlays) {
      const op = overlayProfiles[o.path];
      if (op && op.bins.length > 0) spoken.push({ name: o.name, bins: op.bins });
      else pending++;
    }
    const md = buildProfileReport({
      mapName: name,
      jobId,
      axis,
      bins: profile.bins,
      overlays: spoken,
      pendingOverlays: pending,
    });
    setLastProfileReport(md);
    if (mode === "copy") {
      try {
        await navigator.clipboard.writeText(md);
        flashProfileNote("Copied the QC summary to the clipboard");
        return;
      } catch {
        // clipboard denied (headless, permissions, insecure context) —
        // the download is the honest fallback, and the receipt says so
      }
    }
    const fname = profileReportFilename(axis);
    downloadText(fname, md, "text/markdown;charset=utf-8");
    flashProfileNote(`Downloaded ${fname}${mode === "copy" ? " (clipboard unavailable)" : ""}`);
  };

  /** build/update the slice node from the latest intent snapshot.
   *
   * Two mol* 5.11 quirks verified live against this exact map (EMPIAR-10017
   * postprocess_masked.mrc):
   *  1. the `relativeX/Y/Z` dimension options are REJECTED by the state's
   *     param normalization — the value silently reverts to the x/0 default
   *     (the plane then sits at the box edge, looking like "nothing
   *     happened"). Absolute grid indices (`{ name: 'z', params: 32 }`)
   *     survive creation AND same-name numeric updates, so we convert the
   *     fraction slider to a grid index ourselves.
   *  2. a PD.Mapped NAME switch (axis change) needs a node RECREATE —
   *     updates only flow within the same option name.
   * Deletes target every cell labelled "Slice" (not a remembered builder
   * ref) so a dev hot-refresh can never strand an orphan plane in the
   * scene. */
  const sliceAxisRef = useRef<SliceAxis | null>(null);
  const commitSlice = async () => {
    const plugin = pluginRef.current;
    const VolumeRepresentation3D = VolumeReprRef.current;
    const IsoValue = IsoValueRef.current;
    if (!plugin || !VolumeRepresentation3D || !IsoValue) throw new Error("not ready");
    const st = sliceStateRef.current;

    // every live slice cell — "Slice" is the provider label mol* assigns
    const sliceCells = (): any[] => {
      const out: any[] = [];
      for (const cell of plugin.state.data.cells.values()) {
        if (cell?.obj?.label === "Slice") out.push(cell);
      }
      return out;
    };

    // grid dimensions come from the volume cell (needed for index math)
    const gridDims = (): number[] | null => {
      for (const cell of plugin.state.data.cells.values()) {
        const dims = (cell?.obj?.data as any)?.grid?.cells?.space?.dimensions;
        if (Array.isArray(dims) && dims.length === 3 && dims.every((d: number) => Number.isFinite(d) && d > 1)) {
          return dims as number[];
        }
      }
      return null;
    };

    const setMainAlpha = async (alpha: number) => {
      if (!reprRef.current) return;
      await plugin
        .build()
        .to(reprRef.current)
        .update(VolumeRepresentation3D, (old: any) => ({
          ...old,
          type: {
            ...old.type,
            params: { ...old.type?.params, alpha },
          },
        }))
        .commit();
    };

    const deleteAllSlices = async () => {
      // t1129 — the oblique sheet is ALSO a "Slice" cell (same provider
      // label); the sweep must not eat the face: its own ref opts it out
      // and its own commit path retires it. t1136 — the opt-out rides the
      // TREE (the t1130 law): the cached builder node has a `ref`, not a
      // `.transform`, and this phantom read returned null since the t1130
      // re-plant — the sweep's protection was dead at the same address the
      // hover's applier was (the optional chain swallowed the disease; the
      // sweep would have eaten the face on every axis switch). The
      // transformer-id witness speaks for all three readers.
      let sheetCellRef: string | null = null;
      for (const cell of plugin.state.data.cells.values()) {
        if (String(cell?.transform?.transformer?.id || "").includes("oblique-density-sheet")) {
          sheetCellRef = cell.transform.ref;
          break;
        }
      }
      const cells = sliceCells().filter((c) => c.transform.ref !== sheetCellRef);
      if (cells.length === 0) return;
      const b = plugin.build();
      for (const c of cells) b.delete(c.transform.ref);
      await b.commit();
      sliceRef.current = null;
      sliceAxisRef.current = null;
    };

    if (!st.on) {
      await deleteAllSlices();
      await setMainAlpha(1); // restore the opaque isosurface
      return;
    }

    const dims = gridDims();
    if (!dims) throw new Error("volume dims unavailable");
    const axisIdx = axisIndex(st.axis);
    const dimName = ["x", "y", "z"][axisIdx];
    // t906 — the ONE formula (lib-owned): the clamp is unreachable here
    // (gridDims() gates d>1 and pos is a fraction) but the null is an
    // honest guard, not a lie
    const gridIndex = voxelIndexOf(st.pos, dims[axisIdx]) ?? 0;

    if (sliceAxisRef.current !== st.axis) {
      await deleteAllSlices(); // name switch ⇒ recreate
    }

    const typeParams = (old: any) => ({
      ...old?.type?.params,
      dimension: { name: dimName, params: gridIndex },
      isoValue: IsoValue.relative(st.sign * st.sigma),
      alpha: 1,
    });

    if (!sliceRef.current) {
      // create WITH the requested axis + position in the initial params
      const b = plugin.build();
      const slice = b
        .to(volRef.current)
        .apply(VolumeRepresentation3D, {
          type: { name: "slice", params: typeParams(undefined) },
          colorTheme: { name: "uniform", params: {} },
          sizeTheme: { name: "uniform", params: {} },
        });
      await b.commit();
      sliceRef.current = slice;
      sliceAxisRef.current = st.axis;
    } else {
      // same-axis update — numeric position/threshold only (supported)
      await plugin
        .build()
        .to(sliceRef.current)
        .update(VolumeRepresentation3D, (old: any) => ({
          ...old,
          type: { ...old.type, params: typeParams(old) },
        }))
        .commit();
    }
    // let the isosurface recede behind the slice plane so both read at once
    await setMainAlpha(0.4);
  };

  const pumpSlice = async () => {
    if (phase !== "ready") return;
    if (slicePending.current) return; // in-flight commit re-checks the snapshot
    slicePending.current = true;
    try {
      for (;;) {
        const seen = { ...sliceStateRef.current };
        await commitSlice();
        const now = sliceStateRef.current;
        if (
          now.on === seen.on && now.axis === seen.axis &&
          now.pos === seen.pos && now.sigma === seen.sigma && now.sign === seen.sign
        ) break; // nothing newer arrived while committing
      }
    } catch (err) {
      console.debug("[molstar] slice update skipped", err);
    } finally {
      slicePending.current = false;
    }
  };

  const applySliceIntent = (patch: Partial<{ on: boolean; axis: SliceAxis; pos: number }>) => {
    sliceStateRef.current = {
      ...sliceStateRef.current,
      ...patch,
      sigma: sigmaRef.current,
      sign: signRef.current,
    };
    if (patch.on !== undefined) setSliceOn(patch.on);
    if (patch.axis !== undefined) setSliceAxis(patch.axis);
    if (patch.pos !== undefined) setSlicePos(patch.pos);
    void pumpSlice();
    // 3D → 2D echo: the orthogonal panel's matching tile follows this plane
    // (its ⌖ mirror path comes back through here too — same value, no-op,
    // so the loop terminates)
    window.dispatchEvent(
      new CustomEvent(ORTHO_SLICE_STATE_EVENT, {
        detail: { axis: sliceStateRef.current.axis.toLowerCase(), pos: sliceStateRef.current.pos },
      })
    );
  };

  // Orthogonal panel sync — the 2D slice browser (map-ortho-panel) mirrors
  // its scrubbed plane into the 3D scene through this window CustomEvent.
  // One listener per mount; the intent applier is read through a ref so the
  // listener never goes stale across re-renders (closures would pin the
  // first-render applySliceIntent and with it a stale sigma/sign).
  const sliceIntentRef = useRef(applySliceIntent);
  sliceIntentRef.current = applySliceIntent;

  /**
   * The landscape is a scrub bar (t190): pointer-down jumps, pointer-move
   * DRAGS the plane through the mountains with capture — the intent
   * applier's pump coalesces in-flight commits so a fast scrub commits
   * the latest position, not every pixel of the path.
   */
  const scrubbing = useRef(false);
  const posFromEvent = (e: React.PointerEvent<SVGSVGElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
  };
  const onLandscapePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    scrubbing.current = true;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* detached */ }
    applySliceIntent({ pos: Math.round(posFromEvent(e) * 100) / 100 });
  };
  const onLandscapePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!scrubbing.current) return;
    applySliceIntent({ pos: Math.round(posFromEvent(e) * 100) / 100 });
  };
  const onLandscapePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    scrubbing.current = false;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already gone */ }
  };

  /**
   * Keyboard scrubbing (t191): the strip is a real slider, not just a
   * picture of one — ←/→ nudge 1%, Shift+←/→ nudge 5%, Home/End jump to
   * the ends. Positions come from sliceStateRef (updated synchronously by
   * the intent applier), so key-repeat accumulates correctly even before
   * React re-renders, and the pump's coalescing commits a repeat burst by
   * its latest position — the keyboard gets the same semantics as the drag.
   */
  const nudgePlane = (delta: number) => {
    const cur = sliceStateRef.current.pos;
    applySliceIntent({ pos: Math.min(1, Math.max(0, Math.round((cur + delta) * 100) / 100)) });
  };
  const onLandscapeKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    switch (e.key) {
      case "ArrowLeft": e.preventDefault(); nudgePlane(-step); break;
      case "ArrowRight": e.preventDefault(); nudgePlane(step); break;
      case "Home": e.preventDefault(); applySliceIntent({ pos: 0 }); break;
      case "End": e.preventDefault(); applySliceIntent({ pos: 1 }); break;
    }
  };
  /**
   * Ghost keyboard (t191): the pointer's two doors, keyed — Enter/Space
   * adopt the axis in place (the letter chip's door), arrows adopt AND
   * nudge, Home/End adopt AND jump (the strip's door). A focused ghost
   * never surprises: every key does exactly what its pointer twin does.
   */
  const onGhostKeyDown = (ax: "x" | "y" | "z") => (e: React.KeyboardEvent<SVGSVGElement>) => {
    const adopt = (pos?: number) => {
      e.preventDefault();
      applySliceIntent(
        pos === undefined
          ? { axis: ax.toUpperCase() as SliceAxis }
          : { axis: ax.toUpperCase() as SliceAxis, pos }
      );
    };
    const step = e.shiftKey ? 0.05 : 0.01;
    const cur = Math.round(sliceStateRef.current.pos * 100) / 100;
    switch (e.key) {
      case "Enter":
      case " ": adopt(); break;
      case "ArrowLeft": adopt(Math.max(0, Math.round((cur - step) * 100) / 100)); break;
      case "ArrowRight": adopt(Math.min(1, Math.round((cur + step) * 100) / 100)); break;
      case "Home": adopt(0); break;
      case "End": adopt(1); break;
    }
  };

  /** ghost click = adopt that axis AND jump to the clicked position, one intent. */
  const jumpToGhost = (axis: "x" | "y" | "z") => (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    applySliceIntent({ axis: axis.toUpperCase() as SliceAxis, pos: Math.round(frac * 100) / 100 });
  };
  useEffect(() => {
    const onOrtho = (e: Event) => {
      const d = (e as CustomEvent<{ axis?: string; pos?: number }>).detail;
      const axis = d?.axis?.toUpperCase();
      if (axis !== "X" && axis !== "Y" && axis !== "Z") return;
      const pos =
        typeof d.pos === "number" && Number.isFinite(d.pos)
          ? Math.min(1, Math.max(0, d.pos))
          : 0.5;
      sliceIntentRef.current({ on: true, axis, pos });
    };
    window.addEventListener(ORTHO_SLICE_EVENT, onOrtho);
    return () => window.removeEventListener(ORTHO_SLICE_EVENT, onOrtho);
  }, []);

  // t556 — the oblique block's ⌖: swing the camera to look straight down
  // the cut's normal. The plane itself cannot ride Mol*'s axis-aligned
  // slice, but the camera CAN agree with it — the face-on view that makes
  // the 2D cut and the 3D scene describe the same geometry. Same easing
  // and focus law as the axis presets (dir/up swing, target + radius
  // kept); the ortho panel owns the chirality math (dir = +n, up = −v).
  useEffect(() => {
    const onObliqueView = (e: Event) => {
      const d = (e as CustomEvent<{ normal?: number[]; up?: number[] }>).detail;
      const n = d?.normal;
      const up = d?.up;
      if (!Array.isArray(n) || n.length !== 3 || n.some((c) => !Number.isFinite(c))) return;
      if (!Array.isArray(up) || up.length !== 3 || up.some((c) => !Number.isFinite(c))) return;
      applyViewPreset([n[0], n[1], n[2]], [up[0], up[1], up[2]]);
    };
    window.addEventListener(OBLIQUE_VIEW_EVENT, onObliqueView);
    return () => window.removeEventListener(OBLIQUE_VIEW_EVENT, onObliqueView);
  }, []);

  // t557 — the ⌖'s return ticket: the oblique block pulls (synchronous
  // window event), the embed answers with the live view direction. dir =
  // unit (target − position) — exactly the law applyViewPreset drives in
  // reverse (focus(): position = target − dir·d), so adopt → ⌖ lands the
  // camera back on the same face-on line. Only the direction crosses the
  // wire: the block's u/v roll is canonical (⌖ re-snaps it) and offset
  // stays the user's dial (the preset family keeps target at box center,
  // where offset 0 already cuts).
  useEffect(() => {
    const onCameraRequest = () => {
      const cam = pluginRef.current?.canvas3d?.camera;
      if (!cam) return;
      const st = cam.state;
      const t = st.target;
      const p = st.position;
      if (!t || !p) return;
      const dx = t[0] - p[0];
      const dy = t[1] - p[1];
      const dz = t[2] - p[2];
      const len = Math.hypot(dx, dy, dz);
      if (!(len > 1e-9)) return;
      window.dispatchEvent(new CustomEvent<OrthoCameraStateDetail>(ORTHO_CAMERA_STATE_EVENT, {
        detail: { dir: [dx / len, dy / len, dz / len] },
      }));
    };
    window.addEventListener(ORTHO_CAMERA_REQUEST_EVENT, onCameraRequest);
    return () => window.removeEventListener(ORTHO_CAMERA_REQUEST_EVENT, onCameraRequest);
  }, []);

  // σ / sign changes flow into the live slice too (it shares the threshold)
  useEffect(() => {
    if (!sliceStateRef.current.on) return;
    sliceStateRef.current.sigma = sigma;
    sliceStateRef.current.sign = sign;
    void pumpSlice();
  }, [sigma, sign]);

  // t1130 — the sheet's σ coupling RETIRES with the slice node it served:
  // the old mode-'plane' sheet wore the contour's isoValue, so every σ/sign
  // change re-pumped the face. The MESH face wears the FIELD (the tile
  // stretch law, not the contour), the σ slider cuts the SURFACE — the same
  // division the ortho tiles already live by. No σ effect, no re-pump: the
  // face stays put while the surface opens and closes.

  /* ---------------- box clipping (crop the isosurface) ---------------- */

  // ChimeraX-style per-axis clip planes applied to the MAIN isosurface
  // node (not a separate scene node): mol* isosurface visuals carry a
  // `clip` prop ({variant, objects: Plane[]}) evaluated per-pixel in the
  // shader, so updating it is a cheap transform-state update — no rebuild.
  // Each axis has a fraction 0…1; 1 keeps the whole box (plane parked just
  // past the far edge), dragging down crops away the +side. `invert` flips
  // all planes to crop from the −side instead.
  const [clipOn, setClipOn] = useState(false);
  const [clipX, setClipX] = useState(1);
  const [clipY, setClipY] = useState(1);
  const [clipZ, setClipZ] = useState(1);
  const [clipInvert, setClipInvert] = useState(false);
  // t902 — THE FROZEN-ROW CURE (the keyboard-walk scar): the interval rows
  // read keptIntervalOf(clipStateRef.current) at render time, but a reshape
  // with the clip already ON carries only same-value setStates (on:true,
  // x/y/z:1 unchanged) — React bails out, no render fires, and the thumbs,
  // the voxel readout and the export label freeze while the SCENE clips
  // (the ref + pump did their work; only the panel's face stopped speaking).
  // The clock is the render driver: every intent bumps it (always-changes,
  // bailout-proof), the rows re-read the ref, the panel tells the truth
  // again — keyboard, drag and programmatic reshapes alike.
  const [clipRowClock, setClipRowClock] = useState(0);
  /** t260 — a GENERAL anchored box ([lo,hi] fractions per axis), spoken by
   *  the "show in parent" door. The slider language {x,y,z,invert} can only
   *  cut ONE side per axis (kept = [0,frac] or [frac,1] with a GLOBAL
   *  flip); a crop cut off both sides (e.g. X 25–75%) is unrepresentable
   *  there. When `box` is set it OWNS the geometry: commitClip builds up to
   *  two planes per axis (Mol* planes carry their own invert flag), the
   *  sliders stand down (the panel shows the box readout instead), the
   *  export/send buttons read it through keptFractions, and ANY slider/
   *  toggle/reset intent clears it back to the slider language. */
  type ClipBoxState = { lo: [number, number, number]; hi: [number, number, number] };
  const clipStateRef = useRef<{
    on: boolean;
    x: number;
    y: number;
    z: number;
    invert: boolean;
    box: ClipBoxState | null;
    /** t661 — bumped on EVERY clip-affecting intent (axis sliders AND the
     *  oblique mirror), so the pump's settle check can't miss a change that
     *  arrived mid-commit while the slider fields stood still */
    rev: number;
  }>({ on: false, x: 1, y: 1, z: 1, invert: false, box: null, rev: 0 });
  const clipPending = useRef(false);

  /** cartesian box origin + extents (+ basis columns & grid dims) of the
   *  loaded volume, derived from the authoritative
   *  Grid.getGridToCartesianTransform (handles both the 'spacegroup'
   *  transform CCP4 maps carry and plain matrices). Mesh positions are that
   *  matrix applied to voxel indices, so the box runs origin →
   *  origin + extents with extents = basis-column length × dims; the raw
   *  columns let callers walk corners in voxel units (the clip wireframe). */
  const clipBox = (): {
    origin: [number, number, number];
    extents: [number, number, number];
    cols: [[number, number, number], [number, number, number], [number, number, number]];
    dims: number[];
  } | null => {
    const plugin = pluginRef.current;
    const Grid = GridRef.current;
    if (!plugin || !Grid) return null;
    for (const cell of plugin.state.data.cells.values()) {
      const obj = cell?.obj;
      if (obj?.type?.name !== "Volume") continue;
      const grid = obj.data?.grid;
      const dims: number[] | undefined = grid?.cells?.space?.dimensions;
      if (!Array.isArray(dims) || dims.length !== 3) continue;
      try {
        // Mat4 IS a column-major number[16] in mol* — the matrix is the array
        const m = Grid.getGridToCartesianTransform(grid) as number[];
        if (!Array.isArray(m) || m.length < 16) continue;
        const col = (i: number) => [m[i * 4], m[i * 4 + 1], m[i * 4 + 2]] as [number, number, number];
        const cols = [col(0), col(1), col(2)] as [[number, number, number], [number, number, number], [number, number, number]];
        const origin: [number, number, number] = [m[12], m[13], m[14]];
        const extents: [number, number, number] = [
          Math.hypot(...cols[0]) * dims[0],
          Math.hypot(...cols[1]) * dims[1],
          Math.hypot(...cols[2]) * dims[2],
        ];
        if (extents.every((e) => Number.isFinite(e) && e > 0)) return { origin, extents, cols, dims };
      } catch {
        /* fall through */
      }
      return null;
    }
    return null;
  };

  const commitClip = async () => {
    const plugin = pluginRef.current;
    const VolumeRepresentation3D = VolumeReprRef.current;
    if (!plugin || !VolumeRepresentation3D || !reprRef.current) throw new Error("not ready");
    const st = clipStateRef.current;
    const ob = obliqueClipRef.current;

    // t661 — the oblique cut needs the volume geometry even when the box
    // language is off; one clipBox() walk serves both
    const geoBox = clipBox();
    const box = st.on ? geoBox : null;
    // Mol* planes take their normal from the rotation applied to the
    // geometry's default +Y — an angle-0 rotation leaves EVERY plane
    // Y-normal, which (probe-clip-side verdict, Task 260) turns the whole
    // slider language into one fixed Y half-space cut that ignores frac
    // entirely: z 0.02, 0.5 and 0.98 all kept the same 395 px. These
    // per-axis rotations point the normal along the axis (the same
    // axis+angle recipe molstar's own MVS clip helper uses), so a plane at
    // frac with invert=false keeps [0, frac] — exactly what the wireframe,
    // the 2D tiles and the export have been saying all along.
    const PLANE_ROTATION: Record<0 | 1 | 2, { axis: [number, number, number]; angle: number }> = {
      0: { axis: [0, 0, -1], angle: 90 }, // normal +X
      1: { axis: [1, 0, 0], angle: 0 }, // normal +Y (already the default)
      2: { axis: [1, 0, 0], angle: 90 }, // normal +Z
    };
    // `inv` is PER-PLANE: the slider language shares the global flip, but a
    // general box needs opposite directions on the same axis (the lo plane
    // keeps the + side, the hi plane keeps the − side) — Mol* planes carry
    // their own invert, so one builder serves both languages.
    const plane = (axisIdx: 0 | 1 | 2, frac: number, inv: boolean) => {
      const rot = PLANE_ROTATION[axisIdx];
      const axisVec: [number, number, number] =
        axisIdx === 0 ? [1, 0, 0] : axisIdx === 1 ? [0, 1, 0] : [0, 0, 1];
      const pos: [number, number, number] = [0, 0, 0];
      if (box) {
        const along = frac * box.extents[axisIdx];
        pos[0] = box.origin[0] + axisVec[0] * along;
        pos[1] = box.origin[1] + axisVec[1] * along;
        pos[2] = box.origin[2] + axisVec[2] * along;
      }
      return {
        type: "plane",
        invert: inv,
        position: pos,
        rotation: { axis: rot.axis, angle: rot.angle },
        scale: [1, 1, 1] as [number, number, number],
        transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as number[],
      };
    };

    const objects = !st.on || !box
      ? []
      : st.box
        ? // anchored-box language: two opposing planes per cut axis. With
          // the normals pointing along +axis, invert=false keeps the − side
          // ([0, hi]) and invert=true keeps the + side ([lo, 1]) — their
          // intersection IS the box.
          ([
            [0, st.box.lo[0], st.box.hi[0]],
            [1, st.box.lo[1], st.box.hi[1]],
            [2, st.box.lo[2], st.box.hi[2]],
          ] as const)
            .flatMap(([axisIdx, lo, hi]) => {
              const planes: ReturnType<typeof plane>[] = [];
              if (lo > 0.001) planes.push(plane(axisIdx as 0 | 1 | 2, lo, true));
              if (hi < 0.999) planes.push(plane(axisIdx as 0 | 1 | 2, hi, false));
              return planes;
            })
        : ([
            [0, st.x],
            [1, st.y],
            [2, st.z],
          ] as const)
          // frac 1 ≡ no clip on this axis — leave the plane out entirely
          .filter(([, f]) => f < 0.999)
          .map(([axisIdx, f]) => plane(axisIdx as 0 | 1 | 2, f, st.invert));

    // t661 — the oblique cut rides ALONGSIDE the box/slider planes (clip
    // objects intersect: crop + section compose). No geometry → no plane:
    // an honest uncut surface beats a guessed half-space.
    if (ob.on && geoBox) {
      const obliquePlane = buildObliqueClipPlane(
        { theta: ob.theta, phi: ob.phi, offset: ob.offset },
        ob.invert,
        geoBox
      );
      if (obliquePlane) (objects as unknown[]).push(obliquePlane);
    }

    await plugin
      .build()
      .to(reprRef.current)
      .update(VolumeRepresentation3D, (old: any) => ({
        ...old,
        type: {
          ...old.type,
          params: {
            ...old.type?.params,
            clip: { variant: "pixel", objects },
          },
        },
      }))
      .commit();
  };

  const pumpClip = async () => {
    if (phase !== "ready") return;
    if (clipPending.current) return;
    clipPending.current = true;
    try {
      for (;;) {
        const seen = { ...clipStateRef.current };
        await commitClip();
        const now = clipStateRef.current;
        if (
          now.on === seen.on && now.invert === seen.invert &&
          now.x === seen.x && now.y === seen.y && now.z === seen.z &&
          now.box === seen.box && now.rev === seen.rev
        ) break;
      }
    } catch (err) {
      console.debug("[molstar] clip update skipped", err);
    } finally {
      clipPending.current = false;
    }
  };

  const applyClipIntent = (
    patch: Partial<{
      on: boolean;
      x: number;
      y: number;
      z: number;
      invert: boolean;
      box: ClipBoxState | null;
    }>
  ) => {
    // box semantics: ANY intent without an explicit box leaves the slider
    // language in charge — sliders, toggle, flip and reset all dissolve the
    // anchored box (a first drag converts the read-only anchor into live
    // slider geometry); only a bookmark restore or applyClipBoxIntent
    // carries one
    clipStateRef.current = {
      ...clipStateRef.current,
      ...patch,
      box: patch.box !== undefined ? patch.box : null,
      rev: clipStateRef.current.rev + 1,
    };
    if (patch.on !== undefined) setClipOn(patch.on);
    if (patch.invert !== undefined) setClipInvert(patch.invert);
    if (patch.x !== undefined) setClipX(patch.x);
    if (patch.y !== undefined) setClipY(patch.y);
    if (patch.z !== undefined) setClipZ(patch.z);
    // t902 — the frozen-row cure's driver (see the declaration's scar note):
    // the rows speak the ref, the ref just moved, the clock makes the
    // re-render happen even when every field setState above was a no-op
    setClipRowClock((n) => n + 1);
    void pumpClip();
    // 3D → 2D echo (t253): the ortho tiles speak the clip's state — a kept-
    // region outline on surviving planes, a "clipped" badge on removed ones
    // (map-ortho-panel draws it; the wireframe overlay here stays the 3D
    // scene's own speaker)
    window.dispatchEvent(
      new CustomEvent(ORTHO_CLIP_STATE_EVENT, {
        detail: {
          on: clipStateRef.current.on,
          x: clipStateRef.current.x,
          y: clipStateRef.current.y,
          z: clipStateRef.current.z,
          invert: clipStateRef.current.invert,
          box: clipStateRef.current.box,
        },
      })
    );
  };

  /** t260 — anchor the clip on a GENERAL box ([lo,hi] fractions per axis).
   *  The sliders stand down (their states park at 1 = uncut); the panel
   *  shows the box readout, the wireframe draws the box, the 2D tiles speak
   *  its kept intervals and the export/send buttons read keptFractions. */
  const applyClipBoxIntent = (lo: [number, number, number], hi: [number, number, number]) => {
    applyClipIntent({
      on: true,
      x: 1,
      y: 1,
      z: 1,
      invert: false,
      box: { lo: [...lo] as [number, number, number], hi: [...hi] as [number, number, number] },
    });
  };

  // t905 — the slab seat: dragging either face of an axis' two-thumb slider
  // mints/updates the LIVE box. The other axes keep their CURRENT kept
  // intervals (keptIntervalOf reads whichever language speaks for them), so
  // a slab on one axis composes with planes/slabs on the others — the same
  // intersection the box planes build in commitClip. The invert flag
  // dissolves into the minted box (the kept REGION is preserved exactly;
  // which side was kept stops mattering once both faces are in hand).
  const applyClipAxisInterval = (axis: 0 | 1 | 2, rawLo: number, rawHi: number) => {
    const st = clipStateRef.current;
    const [lo, hi] = normalizeInterval(rawLo, rawHi);
    const next = ([0, 1, 2] as const).map((i) =>
      i === axis ? ([lo, hi] as [number, number]) : keptIntervalOf(st, i)
    );
    applyClipBoxIntent(
      [next[0][0], next[1][0], next[2][0]],
      [next[0][1], next[1][1], next[2][1]]
    );
  };

  // t260 — the "show in parent" door's opening statement: once the volume
  // is loaded and ready (and only then — the fractions need the grid's real
  // dims), anchor the clip on the box the card handed in. Once per mount;
  // the dialog remounts the embed on every open, so each open re-anchors
  // while a plain "View in 3D" (no box) opens untouched.
  const initialBoxDone = useRef(false);
  useEffect(() => {
    if (phase !== "ready" || initialBoxDone.current || !initialClipBox) return;
    const cb = clipBox();
    if (!cb || cb.dims.length !== 3) return;
    const d = cb.dims;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const lo = [0, 1, 2].map((i) => clamp(initialClipBox.start[i] / d[i])) as [number, number, number];
    const hi = [0, 1, 2].map((i) =>
      clamp((initialClipBox.start[i] + initialClipBox.size[i]) / d[i])
    ) as [number, number, number];
    // a zero-area axis (start ≥ dims — a stale/foreign header) anchors to
    // nothing: skip the door's box instead of clipping the map away
    if (lo.every((l, i) => l < hi[i] - 1e-6)) {
      initialBoxDone.current = true;
      applyClipBoxIntent(lo, hi);
    }
    // clipBox/applyClipBoxIntent are stable component closures; the guard
    // refs make the effect idempotent regardless of render churn
  }, [phase, initialClipBox]);

  /* ---------------- the oblique 3D cut (t661) ---------------- */

  // The ortho block's ✂ mirrors its settled plane here and the ISOSURFACE
  // opens along it (commitClip appends the plane object). One state source
  // (obliqueClipRef) feeds the commit, the chip and the bookmark capture;
  // the React mirror is only the chip's face. invert lives on THIS side:
  // which half of the surface survives is a 3D viewing choice, not part
  // of the 2D plane's geometry.
  const [obliqueClip, setObliqueClip] = useState({
    on: false,
    theta: 45,
    phi: 30,
    offset: 0,
    invert: false,
  });
  const obliqueClipRef = useRef({ ...obliqueClip });

  // t907 — the cut's depth voice: the offset's honest address (voxel
  // pitches from the grid center along the cut's own normal). The % is
  // a share of a support that VARIES with the angles (the same +30% is
  // a different depth at θ 0 than at θ 45) — the voxels do not. Null
  // grid → the empty suffix (the honest silence the lib pins; in
  // practice a cut only exists over a loaded volume).
  const obliqueDepthSuffix = () => {
    const sup = gridDims ? obliqueSupportVox(gridDims, obliqueClip.theta, obliqueClip.phi) : null;
    return sup === null ? "" : ` · ${obliqueDepthVoice(obliqueDepthVox(obliqueClip.offset, sup))}`;
  };

  const applyObliqueClipIntent = (
    patch: Partial<{ on: boolean; theta: number; phi: number; offset: number; invert: boolean }>
  ) => {
    obliqueClipRef.current = { ...obliqueClipRef.current, ...patch };
    setObliqueClip({ ...obliqueClipRef.current });
    clipStateRef.current = { ...clipStateRef.current, rev: clipStateRef.current.rev + 1 };
    void pumpClip();
    // t1129 — the face follows the plane it is the face OF: every cut
    // intent keeps the density image and the surface opening agreed on
    // where the plane sits. t1131 — HOW the face chooses to follow depends
    // on the word: an existence word (the cut's or the sheet's own toggle,
    // a retirement) walks in IMMEDIATELY — a click must feel instant and
    // the retirement law never waits; a numbers-only scrub rides the
    // trailing debounce (one lattice build after the hand rests); and an
    // invert-only flip calls NO rebuild at all — the mesh reads the plane,
    // never the kept half, so the face cannot move (the pumpSheet seen-set
    // has ignored invert since t1130; now the pump isn't even scheduled).
    const numberWords =
      patch.theta !== undefined || patch.phi !== undefined || patch.offset !== undefined;
    if (patch.on !== undefined) {
      requestSheetPump(true); // existence word — instant (mount and retire)
    } else if (numberWords) {
      requestSheetPump(false); // the plane moved — the debounced chase
    }
    // else: invert-only (or an empty patch) — the face cannot move; no build
    // 3D → 2D ACK (t661): the block's ✂ follows the scene — chip clear and
    // bookmark restores retire/revive the cut outside its sliders, and the
    // toggle must not lie about which of those states is live. t1129 — the
    // detail also carries the face's LIVE truth (preference AND cut both
    // on), so the block's ▣ is pressed exactly when a face is showing.
    window.dispatchEvent(
      new CustomEvent(OBLIQUE_CLIP_STATE_EVENT, {
        detail: {
          ...obliqueClipRef.current,
          sheet: sheetStateRef.current.on && obliqueClipRef.current.on,
        },
      })
    );
  };

  // t1131 — THE STALE-LISTENER CURE (a real bug, live-caught this window):
  // the t661 clip listener called applyObliqueClipIntent DIRECTLY inside a
  // []-deps effect — the closure froze on the FIRST render, whose `phase`
  // is still "loading", so the stale pumpClip/pumpSheet early-returned
  // FOREVER on the event wire: the panel's ✂ updated the state mirrors
  // (stable refs + the stable setter — the chip and the ACK kept lying
  // convincingly) but the SCENE's surface clip and the face's rebuilds
  // never ran on this path. The rides that showed the cut working were
  // Fast-Refresh re-subscriptions (each hot edit re-runs the [] effect with
  // the then-current closure — phase already "ready"); a fresh dialog was
  // silently dead. THE FAMILY'S OWN LAW (the slice listener's comment says
  // it: "the intent applier is read through a ref so the listener never
  // goes stale" — sliceIntentRef, sheetIntentRef): read the applier through
  // a ref. The off-heartbeat branch rides the same ref.
  const obliqueClipIntentRef = useRef(applyObliqueClipIntent);
  obliqueClipIntentRef.current = applyObliqueClipIntent;
  useEffect(() => {
    const onObliqueClip = (e: Event) => {
      const d = (e as CustomEvent<{ on?: unknown; theta?: unknown; phi?: unknown; offset?: unknown }>)
        .detail;
      if (!d || typeof d !== "object") return;
      if (d.on !== true) {
        // the block's off-heartbeats retire the plane only when one is
        // actually out (a fresh embed never pumps for a cut it never had)
        if (obliqueClipRef.current.on) obliqueClipIntentRef.current({ on: false });
        return;
      }
      const theta =
        typeof d.theta === "number" && Number.isFinite(d.theta)
          ? Math.min(180, Math.max(0, d.theta))
          : null;
      const phi =
        typeof d.phi === "number" && Number.isFinite(d.phi)
          ? Math.min(360, Math.max(0, d.phi))
          : null;
      const offset =
        typeof d.offset === "number" && Number.isFinite(d.offset)
          ? Math.min(1, Math.max(-1, d.offset))
          : null;
      if (theta === null || phi === null || offset === null) return;
      obliqueClipIntentRef.current({ on: true, theta, phi, offset });
    };
    window.addEventListener(OBLIQUE_CLIP_EVENT, onObliqueClip);
    return () => window.removeEventListener(OBLIQUE_CLIP_EVENT, onObliqueClip);
  }, []);

  /* ---------------- the cut's face (t1129, the oblique sheet) -------- */

  // The density sheet ON the oblique cut plane — a second slice node in
  // Mol*'s 'plane' mode, wearing the data the cut crosses. One geometry
  // father (buildObliqueSheetPlane → the lib's anchor word), one pump
  // family pattern (the settle loop re-reads BOTH gates — the sheet's own
  // preference AND the cut's liveness — so a scrub during a commit lands
  // the newest truth), and one retirement law: no cut, no face.
  const deleteSheet = async () => {
    // t1130 — delete by the TREE's own witness, not the cached builder node:
    // the live ride's face-off threw "Cannot read properties of undefined
    // (reading 'ref')" off the cached To while the tree still held the cell
    // (pressed=false but cellExists=true — the state split). The tree is the
    // one truth: find the sheet cell by its transformer id and delete THAT
    // ref (the offline repro's working shape), then clear the cache either way.
    const plugin = pluginRef.current;
    if (!plugin) { sheetRef.current = null; return; }
    let ref: string | null = null;
    for (const cell of plugin.state.data.cells.values()) {
      if (String(cell?.transform?.transformer?.id || "").includes("oblique-density-sheet")) {
        ref = cell.transform.ref;
        break;
      }
    }
    if (!ref) { sheetRef.current = null; return; }
    const b = plugin.build();
    b.delete(ref);
    await b.commit();
    sheetRef.current = null;
  };

  const commitSheet = async () => {
    const plugin = pluginRef.current;
    if (!plugin || !volRef.current || !GridRef.current) throw new Error("not ready");
    const ob = obliqueClipRef.current;
    // t1131 — the legend is CLEARED at the gate and minted only after a
    // commit actually lands: the ref holds a key only when a face is
    // really wearing it, so the pump's one announcement per settle can
    // never describe a face the scene no longer keeps (an error path —
    // the throw below — announces the honest null too)
    sheetLegendRef.current = null;
    // the retirement law: the preference may sleep, the cut may be off —
    // either way the face comes down (the scene never keeps a sheet whose
    // plane is gone)
    if (!sheetStateRef.current.on || !ob.on) {
      await deleteSheet();
      return;
    }
    const geo = clipBox();
    const sheet = geo ? buildObliqueSheetPlane({ theta: ob.theta, phi: ob.phi, offset: ob.offset }, geo) : null;
    if (!sheet) {
      await deleteSheet(); // honest no-face — no guessed geometry
      return;
    }
    // the plane∩box trace: the guide's polygon (the same world-space trace
    // the 3D guide draws — one geometry father, the face is its inlay)
    const guide = geo
      ? buildObliqueGuidePlane({ theta: ob.theta, phi: ob.phi, offset: ob.offset }, false, geo, geo.cols)
      : null;
    if (!guide || guide.polygon.length < 3) {
      await deleteSheet();
      return;
    }
    // the volume's own grid: the sampler walks it trilinearly (the same
    // CPU path the t1129 offline experiment verified healthy)
    let grid: any = null;
    for (const cell of plugin.state.data.cells.values()) {
      const obj = (cell as any)?.obj;
      if (obj?.type?.name !== "Volume") continue;
      if (obj?.data?.grid?.cells?.space?.dimensions) { grid = obj.data.grid; break; }
    }
    if (!grid) {
      await deleteSheet();
      return;
    }
    const window_ = densityWindow(grid);
    if (!window_) {
      await deleteSheet();
      return;
    }
    const sampler = GridRef.current.makeGetTrilinearlyInterpolated(grid, "none");
    const arrays = buildObliqueSheetMesh({
      polygon: guide.polygon,
      point: sheet.point,
      normal: sheet.normal,
      sampler: (p) => sampler(p as never) as number,
      grayLo: window_[0],
      grayHi: window_[1],
    });
    if (!arrays) {
      await deleteSheet(); // the honest no-face (empty lattice / no samples)
      return;
    }
    let kit: SheetKit;
    try {
      kit = await ensureSheetKit();
    } catch (err) {
      console.debug("molstar] sheet kit unavailable — no face", err);
      await deleteSheet();
      return;
    }
    const SheetTransform = ensureSheetTransform(kit);
    const params = { geometry: arrays, rev: ++sheetRevRef.current };
    if (!sheetRef.current) {
      // create WITH the geometry in the initial params (the axis slice's
      // own create-with-state law — a node is never born empty then told);
      // the provider node is the tracked one — deleting it takes the repr
      // child down with it (the subtree dies with its root)
      const b = plugin.build();
      const provider = b
        .to(volRef.current)
        .apply(SheetTransform, params);
      provider.apply(ShapeRepresentation3DRef.current, {});
      await b.commit();
      sheetRef.current = provider as unknown as { transform: { ref: string } };
    } else {
      // same-node update — the rev bump tells the transform the geometry
      // changed; Recreate re-applies from the new params in one transaction.
      // t1130 — ONE-ARG shape: the builder's update(paramsOrTransformer,
      // provider) treats a second arg as an immer-style RECIPE over the old
      // params (the offline repro: a two-arg call with a VALUE object drove
      // the cell to its DEFAULTS — rev 0, no geometry, "no sheet geometry").
      // The values ride alone; the transform argument was always cosmetic.
      await plugin
        .build()
        .to(sheetRef.current)
        .update(params)
        .commit();
    }
    // t1131 — the commit landed: the legend is MADE of the arrays the
    // scene now wears (the lib's sheetLegendOf — never a second ramp);
    // the pump announces it once the settle loop breaks
    sheetLegendRef.current = sheetLegendOf(arrays, window_[0], window_[1]);
  };

  const pumpSheet = async () => {
    if (phase !== "ready") return;
    if (sheetPending.current) return; // in-flight commit re-checks the gates
    sheetPending.current = true;
    try {
      for (;;) {
        // t1130 — the mesh face is σ-INDEPENDENT (the contour slider cuts
        // the surface, the face wears the field): the seen-set tracks the
        // sheet's preference and the cut's four numbers only — a σ scrub
        // during a commit no longer forces a needless lattice rebuild
        const seenSheet = sheetStateRef.current.on;
        const seenCut = { ...obliqueClipRef.current };
        await commitSheet();
        const nowSheet = sheetStateRef.current.on;
        const nowCut = obliqueClipRef.current;
        if (
          nowSheet === seenSheet &&
          nowCut.on === seenCut.on && nowCut.theta === seenCut.theta &&
          nowCut.phi === seenCut.phi && nowCut.offset === seenCut.offset
        ) break; // nothing newer arrived while committing
      }
    } catch (err) {
      console.debug("molstar] sheet update skipped", err);
    } finally {
      sheetPending.current = false;
      // t1131 — ONE announcement per settled pump: the last commit's own
      // key (or the honest null — the gates cleared it). The panel's strip
      // is MADE of what the face last wore, so it can never lead the scene.
      if (announcedSheetLegendRef.current !== sheetLegendRef.current) {
        announcedSheetLegendRef.current = sheetLegendRef.current;
        window.dispatchEvent(
          new CustomEvent(OBLIQUE_SHEET_LEGEND_EVENT, { detail: { legend: sheetLegendRef.current } })
        );
      }
    }
  };

  // t1131 — the pump's DOOR: toggles walk straight in (a click must feel
  // instant, the retirement law never waits), a numbers-only scrub rides
  // the trailing 180ms debounce (the newest plane wins, one lattice build
  // after the hand rests — the 2D tiles' PROBE_REFETCH_MS law). The timer
  // resets on every new word: a continuous drag holds the build until the
  // breath arrives, exactly when the 2D tiles' img refetches.
  const requestSheetPump = (immediate: boolean) => {
    if (sheetDebounceTimer.current) {
      clearTimeout(sheetDebounceTimer.current);
      sheetDebounceTimer.current = null;
    }
    if (immediate) {
      void pumpSheet();
      return;
    }
    sheetDebounceTimer.current = setTimeout(() => {
      sheetDebounceTimer.current = null;
      void pumpSheet();
    }, SHEET_SCRUB_DEBOUNCE_MS);
  };
  // the announcement's dedup seat: CustomEvents are cheap but a pump that
  // rebuilt nothing (the settle loop's own honesty) must not re-speak an
  // unchanged key — the panel keeps its state, the wire stays quiet
  const announcedSheetLegendRef = useRef<SheetLegend | null>(null);

  const applySheetIntent = (patch: Partial<{ on: boolean }>) => {
    sheetStateRef.current = { ...sheetStateRef.current, ...patch };
    if (patch.on !== undefined) setSheetOn(patch.on);
    void pumpSheet();
    // 3D → 2D ACK: the SAME wire the cut echoes on (one truth per plane)
    // — the face field speaks the LIVE truth (preference AND cut both on),
    // so the panel's ▣ is pressed exactly when a face is actually showing
    window.dispatchEvent(
      new CustomEvent(OBLIQUE_CLIP_STATE_EVENT, {
        detail: {
          ...obliqueClipRef.current,
          sheet: sheetStateRef.current.on && obliqueClipRef.current.on,
        },
      })
    );
  };

  // 2D → 3D (t1129): the ortho block's ▣ face toggle — the sheet rides
  // its own wire (the cut's OBLIQUE_CLIP_EVENT speaks {on,theta,phi,offset}
  // and must not grow a second meaning); the intent applier is read
  // through a ref so the listener never goes stale across re-renders
  // (the slice/clip listeners' own law)
  const sheetIntentRef = useRef(applySheetIntent);
  sheetIntentRef.current = applySheetIntent;
  useEffect(() => {
    const onObliqueSheet = (e: Event) => {
      const d = (e as CustomEvent<{ on?: unknown }>).detail;
      if (!d || typeof d !== "object") return;
      sheetIntentRef.current({ on: d.on === true });
    };
    window.addEventListener(OBLIQUE_SHEET_EVENT, onObliqueSheet);
    return () => window.removeEventListener(OBLIQUE_SHEET_EVENT, onObliqueSheet);
  }, []);

  // t1134 — the HOVER wire's 3D ear: the panel's swatch hover names a
  // band, the embed lights THAT group in the scene (ShapeGroup.Loci →
  // the highlight manager — the same address the canvas's own picking
  // speaks). The refusal family: null/leave clears; a stale key (no
  // sheet node, or a band past the shape's groupCount — the key lags the
  // face by one pump at worst) paints NOTHING rather than the wrong
  // band. The applier rides the family's ref law (the t1131 cure's own
  // shape — the listener never goes stale across re-renders).
  const applyObliqueSheetLegendHover = async (band: number | null) => {
    const plugin = pluginRef.current;
    // t1144 — the manager's real name in mol* 5.11 is `interactivity` (the
    // live probe's own census: managers = structure · volume ·
    // interactivity · camera · … — there is NO `interaction` manager). The
    // old read was a dead optional chain: `lm` came back undefined on
    // EVERY hover and the applier bailed silently at this first guard —
    // the t1136 cell-address cure sat unexercised behind a broken door.
    const lm = plugin?.managers?.interactivity?.lociHighlights;
    if (!plugin || !lm) return;
    if (band === null || !Number.isFinite(band) || band < 0) {
      lm.clearHighlights();
      return;
    }
    // t1136 — the address rides the TREE (the t1130 law's own shape: the
    // tree is the one truth). The old read took `.transform?.ref` off the
    // CACHED BUILDER NODE — a StateBuilder.To has a `ref`, NOT a
    // `.transform`, so the optional chain swallowed the exact disease the
    // deleteSheet live ride had already convicted (the "Cannot read
    // properties of undefined (reading 'ref')" off the cached To) into a
    // SILENT no-paint: the ghost-key guard bailed on every hover, and the
    // `as unknown as` cast kept tsc honest-looking while the address was
    // dead. Find the sheet cell by its transformer id — the same witness
    // deleteSheet speaks — and address the band through the CELL's own
    // live shape (the stale-key bound reads groupCount off the data).
    let sheetCell: { transform: { ref: string }; obj?: { data?: unknown } } | null = null;
    for (const cell of plugin.state.data.cells.values()) {
      if (String(cell?.transform?.transformer?.id || "").includes("oblique-density-sheet")) {
        sheetCell = cell;
        break;
      }
    }
    if (!sheetCell) return; // no face on the scene — a ghost key paints nothing
    // t1144 — the transform's obj.data is the LAZY shape provider
    // ({label, data, params, getShape, geometryUtils}); the REAL Shape
    // (groupCount · getColor · geometry…) lives one `.data` deeper. The
    // old read took groupCount off the provider — undefined — and the
    // Loci addressed the provider, not the shape: even with the right
    // manager the paint had no address to land on.
    const shape = (sheetCell.obj?.data as { data?: unknown } | null | undefined)?.data as
      | { groupCount: number }
      | null
      | undefined;
    if (!shape || typeof shape.groupCount !== "number" || band >= shape.groupCount) return; // the stale-key bound
    const kit = await ensureSheetKit();
    const int = await import("molstar/lib/mol-data/int");
    lm.highlight({
      loci: kit.ShapeGroup.Loci(shape, [{ ids: int.OrderedSet.ofSortedArray([band]), instance: 0 }]),
    });
  };
  const obliqueSheetLegendHoverRef = useRef(applyObliqueSheetLegendHover);
  obliqueSheetLegendHoverRef.current = applyObliqueSheetLegendHover;
  useEffect(() => {
    const onLegendHover = (e: Event) => {
      const d = (e as CustomEvent<{ band?: unknown }>).detail;
      obliqueSheetLegendHoverRef.current(typeof d?.band === "number" ? d.band : null);
    };
    window.addEventListener(OBLIQUE_SHEET_LEGEND_HOVER_EVENT, onLegendHover);
    return () => window.removeEventListener(OBLIQUE_SHEET_LEGEND_HOVER_EVENT, onLegendHover);
  }, []);

  /* ---------------- sub-volume export (t254) ---------------- */

  // The kept box, written out: the crop the clip planes visualize becomes
  // a standalone .mrc download (the RELION box-subregion workflow). The
  // clip's invert side resolves HERE — the API speaks plain geometry
  // ([lo, hi] fractions per axis), so export and wireframe always tell
  // the same story from one state source (clipStateRef).
  const keptFractions = (): [number, number][] => {
    const st = clipStateRef.current;
    // t260 — the anchored box speaks its own intervals directly: the export
    // of a parent opened on a crop's box re-materializes EXACTLY that crop
    // (same geometry, same numbers the header carries)
    if (st.box) return [[st.box.lo[0], st.box.hi[0]], [st.box.lo[1], st.box.hi[1]], [st.box.lo[2], st.box.hi[2]]];
    // an unclipped axis (frac 1) carries NO plane even when inverted —
    // commitClip leaves it out entirely, so the scene keeps the full
    // extent, and the export must tell the scene's truth (t254 lesson:
    // the naive [v, 1] collapse made the label claim a 1-voxel axis the
    // scene never cropped)
    const per = (v: number): [number, number] =>
      v >= 0.999 ? [0, 1] : st.invert ? [v, 1] : [0, v];
    return [per(st.x), per(st.y), per(st.z)];
  };

  const exportSubvolume = () => {
    if (!clipStateRef.current.on) return;
    const [[x0, x1], [y0, y1], [z0, z1]] = keptFractions();
    const qs = new URLSearchParams({
      path,
      x0: String(x0),
      x1: String(x1),
      y0: String(y0),
      y1: String(y1),
      z0: String(z0),
      z1: String(z1),
    });
    // native download (the route answers Content-Disposition: attachment)
    const a = document.createElement("a");
    a.href = `/api/jobs/${jobId}/outputs/subvolume?${qs.toString()}`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // the export's voxel dims, computed EXACTLY as the server converts the
  // fractions (floor/ceil) — the label never lies about the file size
  const exportDims = (): [number, number, number] | null => {
    const box = clipBox();
    if (!box) return null;
    const [[x0, x1], [y0, y1], [z0, z1]] = keptFractions();
    const d = box.dims;
    return [
      Math.max(1, Math.ceil(x1 * d[0]) - Math.floor(x0 * d[0])),
      Math.max(1, Math.ceil(y1 * d[1]) - Math.floor(y0 * d[1])),
      Math.max(1, Math.ceil(z1 * d[2]) - Math.floor(z0 * d[2])),
    ];
  };

  // t255 — the crop joins the pipeline: send the kept box to a NEW Import
  // Map job. The server materializes the crop into the parent's SubVolumes/
  // folder, creates the job and wires the edge parent→import; this side
  // only speaks the same fractions the download speaks — one geometry, two
  // destinations (a file in Downloads AND a citizen of the workflow graph).
  const [clipSendNote, setClipSendNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [sendBusy, setSendBusy] = useState(false);
  const sendNoteTimer = useRef<number | null>(null);
  const flashSendNote = (text: string, ok: boolean) => {
    setClipSendNote({ text, ok });
    // t900 — the receipt rides the app's ONE toast lane as well: the
    // panel's note lives inside the viewer dialog, and when the send
    // happens beside a stacked inspector the note can sit under the
    // inspector's z-order (the t898 walk's buried-confirmation quirk —
    // the send worked, the confirmation was invisible). The toast
    // viewport is fixed z-[100], above every Dialog, so the receipt is
    // readable wherever the user's attention actually is. The panel note
    // stays — the local face belongs to the panel; the toast is the
    // global face. One state change, two mouths, one birthplace.
    toast({
      title: ok ? "Crop sent to a new job" : "Crop send failed",
      description: text,
      variant: ok ? undefined : "destructive",
    });
    if (sendNoteTimer.current) window.clearTimeout(sendNoteTimer.current);
    sendNoteTimer.current = window.setTimeout(() => setClipSendNote(null), 4200);
  };
  const sendSubvolumeToJob = async () => {
    if (!clipStateRef.current.on || sendBusy) return;
    setSendBusy(true);
    try {
      const [[x0, x1], [y0, y1], [z0, z1]] = keptFractions();
      const res = await fetch(`/api/jobs/${jobId}/outputs/subvolume-job`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, x0, x1, y0, y1, z0, z1 }),
      });
      const data = (await res.json().catch(() => ({}))) as { job?: { name?: string }; error?: string };
      if (!res.ok) {
        flashSendNote(data.error ?? `Send failed (${res.status})`, false);
        return;
      }
      flashSendNote(`Sent — Import Map job "${data.job?.name ?? ""}" created beside its parent`, true);
      void refreshCropShelf(); // t892 — the crop the send just wrote joins the shelf
    } catch (e) {
      flashSendNote(`Send failed: ${String(e)}`, false);
    } finally {
      setSendBusy(false);
    }
  };

  /* ---------------- the crop shelf (t892) ---------------- */

  // The parent's SubVolumes/ folder as a working surface: every
  // self-describing crop lists with its own header geometry (dims + start),
  // and each row can re-anchor the kept box (the t260 anchored-box law —
  // the sliders stand down, wireframe/tiles/export all follow) or
  // re-download exactly that crop. The list route answers with the parent
  // map's own start fields — the one number the client cannot see and the
  // re-anchor math (cropBoxFractions) needs.
  const [cropShelf, setCropShelf] = useState<{
    parent: { dims: [number, number, number]; start: [number, number, number] } | null;
    crops: { name: string; rel: string; dims: [number, number, number]; start: [number, number, number]; bytes: number; mtimeMs: number }[];
  } | null>(null);
  const cropShelfSeq = useRef(0);
  const refreshCropShelf = useCallback(async () => {
    const seq = ++cropShelfSeq.current;
    try {
      const res = await fetch(`/api/jobs/${jobId}/outputs/subvolume-list?path=${encodeURIComponent(path)}`);
      if (!res.ok) {
        if (seq === cropShelfSeq.current) setCropShelf(null);
        return;
      }
      const data = (await res.json()) as {
        parent: { dims: [number, number, number]; start: [number, number, number] } | null;
        crops: { name: string; rel: string; dims: [number, number, number]; start: [number, number, number]; bytes: number; mtimeMs: number }[];
      };
      if (seq === cropShelfSeq.current) setCropShelf(data);
    } catch {
      if (seq === cropShelfSeq.current) setCropShelf(null);
    }
  }, [jobId, path]);
  useEffect(() => {
    void refreshCropShelf();
  }, [refreshCropShelf]);

  // the shelf's two row verbs share one gate: no parent geometry (or a box
  // the math refuses) means no action — the row stays a provenance line
  const cropFractionsOf = useCallback(
    (
      crop: { dims: [number, number, number]; start: [number, number, number] }
    ): { lo: [number, number, number]; hi: [number, number, number] } | null =>
      cropShelf?.parent ? cropBoxFractions(crop, cropShelf.parent) : null,
    [cropShelf]
  );
  const anchorCrop = (crop: { dims: [number, number, number]; start: [number, number, number] }) => {
    const box = cropFractionsOf(crop);
    if (!box) return;
    applyClipBoxIntent(box.lo, box.hi);
  };
  const downloadCrop = (crop: { name: string; dims: [number, number, number]; start: [number, number, number] }) => {
    const box = cropFractionsOf(crop);
    if (!box) return;
    const qs = new URLSearchParams({
      path,
      x0: String(box.lo[0]),
      x1: String(box.hi[0]),
      y0: String(box.lo[1]),
      y1: String(box.hi[1]),
      z0: String(box.lo[2]),
      z1: String(box.hi[2]),
    });
    const a = document.createElement("a");
    a.href = `/api/jobs/${jobId}/outputs/subvolume?${qs.toString()}`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  /* ---------------- clip region wireframe (SVG overlay) --------------- */

  // The clip planes live in the isosurface's shader props — invisible them-
  // selves, so the cropped region's boundary is drawn as a camera-projected
  // 12-edge box outline in an SVG overlay above the canvas. Zero mol* state-
  // tree involvement: each redraw projects the kept-region corners through
  // the LIVE camera (projectionView, column-major) into container pixel
  // space — orbiting/zooming re-fires via camera.changed.
  const guidePathRef = useRef<SVGPathElement | null>(null);
  // per-axis movable-face outlines (the 4 edges of the kept box that lie ON
  // the clip plane) + invisible fat hit paths on top of them — dragging a
  // face directly manipulates the corresponding X/Y/Z clip slider
  const facePathRefs = useRef<(SVGPathElement | null)[]>([null, null, null]);
  const hitPathRefs = useRef<(SVGPathElement | null)[]>([null, null, null]);
  // face-center affordance dots — a small grabbable-looking marker at each
  // movable face's centroid (visual only, like the face outlines)
  const dotRefs = useRef<(SVGCircleElement | null)[]>([null, null, null]);
  // screen-space drag geometry per axis: full-span direction vector (px) and
  // |dir|², captured from the LIVE projection each redraw so a drag mid-orbit
  // still maps correctly. null = axis not currently draggable (degenerate
  // projection, e.g. box edge-on or a corner behind the camera)
  const dragGeomRef = useRef<({ dx: number; dy: number; len2: number } | null)[] | null>(null);
  const dragRef = useRef<{ axis: 0 | 1 | 2; startX: number; startY: number; startFrac: number } | null>(null);
  const [grabAxis, setGrabAxis] = useState<0 | 1 | 2 | null>(null);
  const [hoverAxis, setHoverAxis] = useState<0 | 1 | 2 | null>(null);

  const drawClipGuide = () => {
    const path = guidePathRef.current;
    const camera = pluginRef.current?.canvas3d?.camera;
    if (!path || !camera) return;
    if (!clipStateRef.current.on) {
      path.setAttribute("d", "");
      return;
    }
    const box = clipBox();
    const pv = camera.projectionView as number[] | undefined;
    const w = containerRef.current?.clientWidth ?? 0;
    const h = containerRef.current?.clientHeight ?? 0;
    if (!box || !Array.isArray(pv) || pv.length < 16 || w < 2 || h < 2) {
      path.setAttribute("d", "");
      return;
    }
    const st = clipStateRef.current;
    // t260 — the anchored box draws its own kept region (voxel corners);
    // the slider language derives corners from fracs + the global flip
    const lo: number[] = [];
    const hi: number[] = [];
    if (st.box) {
      for (let i = 0; i < 3; i++) {
        lo.push(st.box.lo[i] * box.dims[i]);
        hi.push(st.box.hi[i] * box.dims[i]);
      }
    } else {
      const fracs = [st.x, st.y, st.z];
      for (let i = 0; i < 3; i++) {
        const fd = fracs[i] * box.dims[i];
        lo.push(st.invert ? fd : 0);
        hi.push(st.invert ? box.dims[i] : fd);
      }
    }
    // 8 corners of the KEPT region in world space (voxel units × basis cols)
    const corner = (a: number, b: number, c: number): [number, number, number] => [
      box.origin[0] + a * box.cols[0][0] + b * box.cols[1][0] + c * box.cols[2][0],
      box.origin[1] + a * box.cols[0][1] + b * box.cols[1][1] + c * box.cols[2][1],
      box.origin[2] + a * box.cols[0][2] + b * box.cols[1][2] + c * box.cols[2][2],
    ];
    const pts = [
      corner(lo[0], lo[1], lo[2]), corner(hi[0], lo[1], lo[2]),
      corner(hi[0], hi[1], lo[2]), corner(lo[0], hi[1], lo[2]),
      corner(lo[0], lo[1], hi[2]), corner(hi[0], lo[1], hi[2]),
      corner(hi[0], hi[1], hi[2]), corner(lo[0], hi[1], hi[2]),
    ];
    const edges: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0], // −Z face
      [4, 5], [5, 6], [6, 7], [7, 4], // +Z face
      [0, 4], [1, 5], [2, 6], [3, 7], // pillars
    ];
    // project through the combined view-projection; edges with an endpoint
    // behind the camera (w ≤ 0) would mirror across the screen — drop them
    const sx: number[] = [];
    const sy: number[] = [];
    const ok: boolean[] = [];
    for (const p of pts) {
      const cx = pv[0] * p[0] + pv[4] * p[1] + pv[8] * p[2] + pv[12];
      const cy = pv[1] * p[0] + pv[5] * p[1] + pv[9] * p[2] + pv[13];
      const cw = pv[3] * p[0] + pv[7] * p[1] + pv[11] * p[2] + pv[15];
      const good = Number.isFinite(cw) && cw > 0.001;
      ok.push(good);
      sx.push(good ? ((cx / cw) + 1) / 2 * w : 0);
      sy.push(good ? (1 - (cy / cw)) / 2 * h : 0);
    }
    let d = "";
    for (const [a, b] of edges) {
      if (!ok[a] || !ok[b]) continue;
      d += `M${sx[a].toFixed(1)} ${sy[a].toFixed(1)}L${sx[b].toFixed(1)} ${sy[b].toFixed(1)}`;
    }
    path.setAttribute("d", d);

    // movable faces + drag geometry — the kept box's face lying ON each clip
    // plane is the grab target; dragging it in screen space maps onto the
    // axis direction through the same projection (direct manipulation).
    // t260 — the anchored box is READ-ONLY (a face drag would have to pick
    // one side of a possibly two-sided cut, and the slider language cannot
    // hold the other): the faces stand down, the box speaks through the
    // panel readout until a slider intent takes the geometry back.
    for (let i = 0; i < 3; i++) {
      const face = facePathRefs.current[i];
      const hit = hitPathRefs.current[i];
      const dot = dotRefs.current[i];
      if (st.box) {
        if (face) face.setAttribute("d", "");
        if (hit) hit.setAttribute("d", "");
        if (dot) dot.setAttribute("r", "0");
        continue;
      }
      let fd = "";
      let cxSum = 0;
      let cySum = 0;
      let n = 0;
      for (const [a, b] of FACE_EDGES[i][st.invert ? 1 : 0]) {
        if (!ok[a] || !ok[b]) continue;
        fd += `M${sx[a].toFixed(1)} ${sy[a].toFixed(1)}L${sx[b].toFixed(1)} ${sy[b].toFixed(1)}`;
        cxSum += sx[a] + sx[b];
        cySum += sy[a] + sy[b];
        n += 2;
      }
      if (face) face.setAttribute("d", fd);
      if (hit) hit.setAttribute("d", fd);
      if (dot) {
        // centroid of the projected face corners; hidden while the face is
        // degenerate (edges dropped behind the camera)
        const show = n === 8 && fd !== ""; // 4 edges × 2 endpoints
        dot.setAttribute("cx", show ? (cxSum / n).toFixed(1) : "0");
        dot.setAttribute("cy", show ? (cySum / n).toFixed(1) : "0");
        dot.setAttribute("r", show ? "3.5" : "0");
      }
    }
    // per-axis full-span screen vector: voxel mid-plane endpoints along the
    // axis, projected — the drag delta projects onto this vector to yield a
    // fraction of the full box extent (same units as the sliders)
    const mid = (j: number) => box.dims[j] / 2;
    const axisDir = (i: 0 | 1 | 2): { dx: number; dy: number; len2: number } | null => {
      const aV = [mid(0), mid(1), mid(2)];
      const bV = [...aV];
      bV[i] = box.dims[i];
      const proj = (v: number[]) => {
        const cx = pv[0] * v[0] + pv[4] * v[1] + pv[8] * v[2] + pv[12];
        const cy = pv[1] * v[0] + pv[5] * v[1] + pv[9] * v[2] + pv[13];
        const cw = pv[3] * v[0] + pv[7] * v[1] + pv[11] * v[2] + pv[15];
        if (!Number.isFinite(cw) || cw <= 0.001) return null;
        return [((cx / cw) + 1) / 2 * w, (1 - (cy / cw)) / 2 * h] as [number, number];
      };
      const a = proj(aV);
      const b = proj(bV);
      if (!a || !b) return null;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len2 = dx * dx + dy * dy;
      return len2 > 25 ? { dx, dy, len2 } : null; // <5 px span → not draggable
    };
    dragGeomRef.current = clipStateRef.current.on && !clipStateRef.current.box
      ? [axisDir(0), axisDir(1), axisDir(2)]
      : null;
  };

  /* -------- the oblique cut's guide (t662) -------- */

  // The cut plane itself is invisible — the guide draws its trace (plane ∩
  // box, from buildObliqueGuidePlane) plus a kept-side tick from the anchor,
  // projected through the LIVE camera exactly like drawClipGuide. Reads the
  // obliqueClipRef (live) so the camera-changed subscription can call it
  // without re-subscribing; the intent effect below covers UI immediacy.
  const obliqueGuideRef = useRef<SVGSVGElement | null>(null);
  const obliquePolyRef = useRef<SVGPathElement | null>(null);
  const obliqueTickRef = useRef<SVGLineElement | null>(null);
  const obliqueTipRef = useRef<SVGCircleElement | null>(null);

  const clearObliqueGuide = () => {
    const poly = obliquePolyRef.current;
    const tick = obliqueTickRef.current;
    const tip = obliqueTipRef.current;
    if (poly) poly.setAttribute("d", "");
    if (tick) {
      tick.setAttribute("x1", "0");
      tick.setAttribute("y1", "0");
      tick.setAttribute("x2", "0");
      tick.setAttribute("y2", "0");
    }
    if (tip) tip.setAttribute("r", "0");
  };

  const drawObliqueGuide = () => {
    const svg = obliqueGuideRef.current;
    if (!svg) return;
    if (!obliqueClipRef.current.on) {
      clearObliqueGuide();
      return;
    }
    const camera = pluginRef.current?.canvas3d?.camera;
    const box = clipBox();
    const pv = camera?.projectionView as number[] | undefined;
    const w = containerRef.current?.clientWidth ?? 0;
    const h = containerRef.current?.clientHeight ?? 0;
    if (!camera || !box || !Array.isArray(pv) || pv.length < 16 || w < 2 || h < 2) {
      clearObliqueGuide();
      return;
    }
    const ob = obliqueClipRef.current;
    const g = buildObliqueGuidePlane(
      { theta: ob.theta, phi: ob.phi, offset: ob.offset },
      ob.invert,
      box,
      box.cols
    );
    if (!g) {
      clearObliqueGuide();
      return;
    }
    // project (same GL pipeline as drawClipGuide); a point behind the camera
    // would mirror the whole trace — the honest absence beats a mirrored one
    const project = (p: [number, number, number]): [number, number] | null => {
      const cx = pv[0] * p[0] + pv[4] * p[1] + pv[8] * p[2] + pv[12];
      const cy = pv[1] * p[0] + pv[5] * p[1] + pv[9] * p[2] + pv[13];
      const cw = pv[3] * p[0] + pv[7] * p[1] + pv[11] * p[2] + pv[15];
      if (!Number.isFinite(cw) || cw <= 0.001) return null;
      return [((cx / cw) + 1) / 2 * w, (1 - (cy / cw)) / 2 * h];
    };
    const poly = obliquePolyRef.current;
    const tick = obliqueTickRef.current;
    const tip = obliqueTipRef.current;
    // the trace — every vertex must survive the projection (the polygon is
    // dropped as a whole, per-edge dropping would draw a chimeric shape)
    let d = "";
    if (g.polygon.length >= 3) {
      const s: [number, number][] = [];
      let okAll = true;
      for (const q of g.polygon) {
        const p2 = project(q);
        if (!p2) {
          okAll = false;
          break;
        }
        s.push(p2);
      }
      if (okAll) {
        for (let i = 0; i < s.length; i++) {
          const a = s[i];
          const b = s[(i + 1) % s.length];
          d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
        }
      }
    }
    if (poly) poly.setAttribute("d", d);
    // the kept-side tick — a short normal stroke promising which half the
    // surface keeps (the flip chip's promise, drawn where the eye is)
    const len = 0.22 * g.support;
    const tipW: [number, number, number] = [
      g.anchor[0] + g.keptDir[0] * len,
      g.anchor[1] + g.keptDir[1] * len,
      g.anchor[2] + g.keptDir[2] * len,
    ];
    const a2 = project(g.anchor);
    const b2 = project(tipW);
    if (tick) {
      if (a2 && b2) {
        tick.setAttribute("x1", a2[0].toFixed(1));
        tick.setAttribute("y1", a2[1].toFixed(1));
        tick.setAttribute("x2", b2[0].toFixed(1));
        tick.setAttribute("y2", b2[1].toFixed(1));
      } else {
        tick.setAttribute("x1", "0");
        tick.setAttribute("y1", "0");
        tick.setAttribute("x2", "0");
        tick.setAttribute("y2", "0");
      }
    }
    if (tip) {
      if (a2 && b2) {
        tip.setAttribute("cx", b2[0].toFixed(1));
        tip.setAttribute("cy", b2[1].toFixed(1));
        tip.setAttribute("r", "2.5");
      } else {
        tip.setAttribute("r", "0");
      }
    }
  };

  /* -------- direct manipulation: drag a wireframe face = drag slider ----- */

  const onFacePointerDown = (axis: 0 | 1 | 2, e: React.PointerEvent<SVGPathElement>) => {
    if (e.button !== 0) return;
    const geom = dragGeomRef.current?.[axis];
    if (!geom) return; // degenerate projection — sliders still work
    e.preventDefault();
    e.stopPropagation();
    // capture routes real-pointer move/up to this element even outside its
    // bounds; a synthetic event's pointerId has no active pointer, so the
    // DOM call throws — the drag itself still works (move/up land here
    // anyway when dispatched on the element)
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer — ignore */
    }
    dragRef.current = {
      axis,
      startX: e.clientX,
      startY: e.clientY,
      startFrac: axis === 0 ? clipStateRef.current.x : axis === 1 ? clipStateRef.current.y : clipStateRef.current.z,
    };
    setGrabAxis(axis);
  };

  const onFacePointerMove = (e: React.PointerEvent<SVGPathElement>) => {
    const drag = dragRef.current;
    const geom = dragGeomRef.current?.[drag?.axis ?? 0];
    if (!drag || !geom) return;
    const dot = (e.clientX - drag.startX) * geom.dx + (e.clientY - drag.startY) * geom.dy;
    const frac = Math.min(1, Math.max(0.02, drag.startFrac + dot / geom.len2));
    applyClipIntent(
      drag.axis === 0 ? { x: frac } : drag.axis === 1 ? { y: frac } : { z: frac },
    );
  };

  const endFaceDrag = (e: React.PointerEvent<SVGPathElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setGrabAxis(null);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  };

  // orbit/zoom/pan → reproject (camera.changed covers every mutation,
  // including drags from mol*'s own controls) — both guides ride the same
  // subscription (the box outline and the oblique trace share the camera)
  useEffect(() => {
    if (phase !== "ready") return;
    const camera = pluginRef.current?.canvas3d?.camera;
    if (!camera?.changed) return;
    const sub = camera.changed.subscribe(() => {
      drawClipGuide();
      drawObliqueGuide();
    });
    return () => {
      try {
        sub.unsubscribe();
      } catch {
        /* cosmetic */
      }
    };
  }, [phase]);

  // t662 — a layout resize re-projects both guides (the camera didn't move,
  // but the viewport did; ResizeObserver catches what camera.changed misses —
  // e.g. the ortho panel growing and re-sharing the dialog's height)
  useEffect(() => {
    if (phase !== "ready") return;
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      drawClipGuide();
      drawObliqueGuide();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [phase]);

  // slider/toggle intent → immediate guide update (the shader clip itself
  // lands asynchronously through pumpClip; the frame previews the intent)
  useEffect(() => {
    if (phase !== "ready" || !clipOn) return;
    drawClipGuide();
  }, [phase, clipOn, clipX, clipY, clipZ, clipInvert]);

  // t662 — the oblique guide follows its own intents the same way (✂,
  // sliders, flip); the mirror state is the dep list, the ref is the truth
  useEffect(() => {
    if (phase !== "ready" || !obliqueClip.on) return;
    drawObliqueGuide();
  }, [phase, obliqueClip.on, obliqueClip.theta, obliqueClip.phi, obliqueClip.offset, obliqueClip.invert]);

  const absolute = stats ? stats.mean + sign * stats.sigma * sigma : null;

  return (
    <div className="relative h-full w-full overflow-hidden rounded-md border bg-white dark:bg-zinc-950">
      <div ref={containerRef} className="h-full w-full" data-molstar-container="true" />

      {/* clip region wireframe — projected live from the mol* camera into
          this overlay. The three movable faces are individually grabbable:
          dragging one maps the pointer delta onto the axis' screen-space
          span (same 0–1 units as the panel sliders). Root SVG is
          pointer-events-none so orbit/zoom passes through everywhere
          except the fat hit strokes. */}
      {clipOn && phase === "ready" && (
        <svg
          className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
          aria-hidden="true"
          data-clip-guide="true"
        >
          <path
            ref={guidePathRef}
            fill="none"
            stroke="#8b5cf6"
            strokeWidth={1.5}
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
            vectorEffect="non-scaling-stroke"
          />
          {/* movable faces — solid violet, emphasized on hover/grab.
              Visual only: pointer-events none so they never steal events
              from the fat hit strokes (or the canvas) beneath/around them */}
          {([0, 1, 2] as const).map((ax) => (
            <path
              key={ax}
              ref={(el) => {
                facePathRefs.current[ax] = el;
              }}
              fill="none"
              stroke="#8b5cf6"
              strokeWidth={hoverAxis === ax || grabAxis === ax ? 3 : 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={hoverAxis === ax || grabAxis === ax ? 1 : 0.75}
              vectorEffect="non-scaling-stroke"
              style={{ pointerEvents: "none" }}
            />
          ))}
          {/* face-center affordance dots — visual only */}
          {([0, 1, 2] as const).map((ax) => (
            <circle
              key={ax}
              ref={(el) => {
                dotRefs.current[ax] = el;
              }}
              fill="#8b5cf6"
              opacity={0.9}
              stroke="white"
              strokeWidth={1}
              style={{ pointerEvents: "none" }}
            />
          ))}
          {/* invisible fat hit strokes — the actual drag targets */}
          {([0, 1, 2] as const).map((ax) => (
            <path
              key={ax}
              ref={(el) => {
                hitPathRefs.current[ax] = el;
              }}
              fill="none"
              stroke="transparent"
              strokeWidth={16}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-stroke cursor-grab touch-none"
              style={{ pointerEvents: "stroke", cursor: grabAxis === ax ? "grabbing" : "grab", touchAction: "none" }}
              onPointerDown={(e) => onFacePointerDown(ax, e)}
              onPointerMove={onFacePointerMove}
              onPointerUp={endFaceDrag}
              onPointerCancel={endFaceDrag}
              onPointerEnter={() => !dragRef.current && setHoverAxis(ax)}
              onPointerLeave={() => setHoverAxis((h) => (h === ax ? null : h))}
            >
              <title>{["X", "Y", "Z"][ax]} clip face — drag to move the plane (sliders in the panel do the same)</title>
            </path>
          ))}
        </svg>
      )}

      {/* t662 — the oblique cut's guide: the plane's trace (plane ∩ box)
          plus a kept-side tick, projected live like the box outline above.
          Pure visual — pointer-events-none everywhere (the cut is steered
          from the 2D block and the chip; no drag targets here). */}
      {obliqueClip.on && phase === "ready" && (
        <svg
          ref={obliqueGuideRef}
          className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
          aria-hidden="true"
          data-oblique-guide="true"
        >
          <path
            ref={obliquePolyRef}
            fill="none"
            stroke="#8b5cf6"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
            vectorEffect="non-scaling-stroke"
          />
          <line
            ref={obliqueTickRef}
            stroke="#8b5cf6"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.95}
            vectorEffect="non-scaling-stroke"
          />
          <circle ref={obliqueTipRef} fill="#8b5cf6" opacity={0.95} stroke="white" strokeWidth={1} />
        </svg>
      )}

      {/* contour control bar */}
      {phase === "ready" && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-end justify-center p-3">
          <div className="pointer-events-auto max-h-[calc(100%-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border bg-card/90 px-4 py-3 shadow-lg backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              <Mountain className="size-3.5 shrink-0 text-running-600" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Contour
              </span>
              <span
                className={cn(
                  "whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums",
                  sign > 0
                    ? "bg-running/10 text-running-700 dark:text-running-300"
                    : "bg-warning/15 text-warning-700 dark:text-warning-300"
                )}
                title={
                  absolute != null
                    ? `threshold = mean ${sign > 0 ? "+" : "−"} σ·${sigma.toFixed(2)}`
                    : undefined
                }
              >
                {sign > 0 ? "" : "−"}
                {sigma.toFixed(2)} σ
              </span>
              {absolute != null ? (
                <span className="font-mono text-[10px] text-muted-foreground">
                  ≈ {absolute.toFixed(4)}
                </span>
              ) : null}
              {/* presets — wrap allowed: slice/clip toggles joined the row and
                  a no-wrap row overflowed the pill on narrow viewers */}
              <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setSigma(p);
                      // t1147 — the canon is worth remembering too: a
                      // preset pick is a settle on this map's memory
                      rememberSigma(p);
                    }}
                    aria-label={`Set contour to ${p} sigma`}
                    className={
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                      (Math.abs(sigma - p) < 0.001
                        ? "bg-running-600 text-white"
                        : "bg-muted text-muted-foreground hover:bg-running/15 hover:text-running-700 dark:hover:text-running-300")
                    }
                  >
                    {p}σ
                  </button>
                ))}
                {/* density sign flip — inverted maps need the negative side */}
                <button
                  type="button"
                  onClick={() => setSign((s) => (s > 0 ? -1 : 1))}
                  aria-pressed={sign < 0}
                  aria-label="Flip contour to the negative density side"
                  title={
                    sign > 0
                      ? "Contour on positive density — flip if the map is inverted (signal below the mean). F key does the same."
                      : "Contour on NEGATIVE density — flip back to positive (F key does the same)"
                  }
                  className={
                    "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                    (sign < 0
                      ? "bg-warning-500 text-white"
                      : "bg-muted text-muted-foreground hover:bg-warning/20 hover:text-warning-700 dark:hover:text-warning-300")
                  }
                >
                  −ρ / +ρ
                </button>
                {/* cross-section toggle — density-image plane through the box */}
                <button
                  type="button"
                  onClick={() => applySliceIntent({ on: !sliceStateRef.current.on })}
                  aria-pressed={sliceOn}
                  aria-label="Toggle cross-section plane"
                  title={
                    sliceOn
                      ? "Hide the cross-section plane"
                      : "Show a cross-section — a density slice through the box (shares the contour level)"
                  }
                  className={
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                    (sliceOn
                      ? "bg-cyan-600 text-white"
                      : "bg-muted text-muted-foreground hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300")
                  }
                >
                  <ScanLine className="h-3 w-3" aria-hidden="true" />
                  Slice
                </button>
                {/* box-clip toggle — crop the isosurface per axis */}
                <button
                  type="button"
                  onClick={() => applyClipIntent({ on: !clipStateRef.current.on })}
                  aria-pressed={clipOn}
                  aria-label="Toggle box clipping"
                  title={
                    clipOn
                      ? "Disable box clipping — show the full isosurface again"
                      : "Clip the isosurface — each axis has two faces; drag either to crop or keep a slab (ChimeraX-style clip planes)"
                  }
                  className={
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                    (clipOn
                      ? "bg-violet-600 text-white"
                      : "bg-muted text-muted-foreground hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300")
                  }
                >
                  <BoxSelect className="h-3 w-3" aria-hidden="true" />
                  Clip
                </button>
              </div>
            </div>
            <Slider
              value={[sigma]}
              min={SIGMA_MIN}
              max={SIGMA_MAX}
              step={0.05}
              onValueChange={(v) => setSigma(v[0] ?? 2)}
              onValueCommit={(v) => {
                const s = v[0] ?? 2;
                // t1147 — the drag's SETTLE remembers, never the drag:
                // onValueChange rides every pixel, the commit is the
                // user's landing (the memory's own unit)
                rememberSigma(s);
              }}
              aria-label="Isosurface contour level in sigma"
              title="Contour σ — [ / ] step the level from the keyboard, F flips the density side"
              className="mt-2.5"
            />
            {/* t1147 — the σ door's memory: the levels the user SETTLED on
                for THIS map, newest first, remembered across opens (the
                honest-empty law: the row exists only when it has rows; the
                forget door exists only beside a memory) */}
            {sigmaHistory.length > 0 && (
              <div
                className="mt-1.5 flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Recent contour levels remembered for this map"
              >
                <span
                  className="font-mono text-[9px] uppercase tracking-wide text-muted-foreground"
                  aria-hidden="true"
                >
                  recent
                </span>
                {sigmaHistory.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => {
                      setSigma(l);
                      rememberSigma(l);
                    }}
                    aria-pressed={Math.abs(sigma - l) < 0.001}
                    aria-label={`Set contour to ${l} sigma (your recent level)`}
                    title="Your recent level for this map — remembered across opens"
                    className={
                      "rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                      (Math.abs(sigma - l) < 0.001
                        ? "bg-cyan-600 text-white"
                        : "bg-muted text-muted-foreground hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300")
                    }
                  >
                    {l}σ
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSigmaHistory([])}
                  aria-label="Forget the remembered contour levels"
                  title="Forget this map's remembered levels (the presets and the slider stay)"
                  className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-warning/15 hover:text-warning-700 dark:hover:text-warning-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            )}
            {/* cross-section panel — controls row + density landscape (t189) */}
            {sliceOn && (
              <div className="mt-2.5 space-y-1.5 rounded-lg border border-cyan-600/25 bg-cyan-600/5 px-2.5 py-2">
                <div className="flex items-center gap-2">
                <ScanLine className="size-3.5 shrink-0 text-cyan-600" aria-hidden="true" />
                <div className="flex items-center gap-0.5" role="group" aria-label="Cross-section axis">
                  {(["X", "Y", "Z"] as SliceAxis[]).map((ax) => (
                    <button
                      key={ax}
                      type="button"
                      onClick={() => applySliceIntent({ axis: ax })}
                      aria-pressed={sliceAxis === ax}
                      title={`Slice perpendicular to the ${ax} axis (${ax} key)`}
                      className={
                        "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                        (sliceAxis === ax
                          ? "bg-cyan-600 text-white"
                          : "bg-muted text-muted-foreground hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300")
                      }
                    >
                      {ax}
                    </button>
                  ))}
                </div>
                <Slider
                  value={[slicePos]}
                  min={0}
                  max={1}
                  step={0.01}
                  onValueChange={(v) => applySliceIntent({ pos: v[0] ?? 0.5 })}
                  aria-label="Cross-section plane position (fraction of the box)"
                  className="flex-1"
                />
                {/* t906 — the honest voice: the address when the grid is
                    known, the % when it is not; the box widens for the
                    combined form instead of truncating it */}
                <span
                  className={
                    (sliceAxDim !== null ? "w-[86px]" : "w-9") +
                    " shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground"
                  }
                  title={
                    sliceAxDim !== null
                      ? `voxel ${voxelIndexOf(slicePos, sliceAxDim)! + 1} of ${sliceAxDim} along ${sliceAxis} — the fraction of the box rides after the dot`
                      : undefined
                  }
                >
                  {voxelSliderVoice(slicePos, sliceAxDim)}
                </span>
                </div>
                {profile ? (
                  <div className="border-t border-cyan-600/20 pt-1.5">
                    <svg
                      viewBox="0 0 100 30"
                      preserveAspectRatio="none"
                      className="block h-9 w-full cursor-crosshair touch-none select-none rounded bg-background/40 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      role="slider"
                      aria-label={`Density profile along the ${sliceAxis} axis — drag to scrub the plane, arrow keys to nudge, Home/End for the ends`}
                      aria-orientation="horizontal"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(slicePos * 100)}
                      aria-valuetext={voxelAriaText(slicePos, sliceAxis, sliceAxDim)}
                      tabIndex={0}
                      onPointerDown={onLandscapePointerDown}
                      onPointerMove={onLandscapePointerMove}
                      onPointerUp={onLandscapePointerUp}
                      onPointerCancel={onLandscapePointerUp}
                      onKeyDown={onLandscapeKeyDown}
                    >
                      <title>Mean density per plane along the slice axis — drag to scrub, arrow keys to nudge, Home/End for the ends</title>
                      {(() => {
                        const n = profile.bins.length;
                        const span = profile.max - profile.min || 1;
                        const pts = profile.bins.map(
                          (v, i) =>
                            `${((i / Math.max(1, n - 1)) * 100).toFixed(2)},${(29.2 - ((v - profile.min) / span) * 26.4).toFixed(2)}`
                        );
                        const py = profile.bins[Math.min(n - 1, Math.round(slicePos * (n - 1)))];
                        const playY = 29.2 - ((py - profile.min) / span) * 26.4;
                        // t203: the band earns a TERRITORY — each speaking
                        // overlay's weakest quarter drawn as a thin bracket
                        // on the landscape itself (the overlay's own colour),
                        // so the betrayal's extent is visible BEFORE any
                        // click and the playhead's presence inside it is
                        // spoken by the brightening. Same lib father as the
                        // chips (localAgreement + weakestBand); a flat
                        // verdict draws nothing (no address, no territory).
                        // t204: the territory opens its own DOOR — pressing
                        // a bracket lands the plane on the band's CENTRE
                        // (the chip's own jump, same receipt), never the
                        // clicked x: a door is pressed, not scrubbed, so
                        // stopPropagation keeps t190's scrub from firing —
                        // the paint is the door, the rest of the strip
                        // stays the scrub. The door answers only the hand:
                        // the layer stays aria-hidden and unfocusable, the
                        // chip remains the keyboard's door.
                        // t208: the pair's TERRITORY joins the landscape —
                        // each pair's thinnest corroboration band (t206's
                        // pairwise weakest) drawn on its OWN row above the
                        // local brackets, in NEUTRAL ink (currentColor —
                        // corroboration belongs to the pair, not to either
                        // map's colour). The same door doctrine as t204:
                        // press it and the plane lands on the band's centre,
                        // the receipt speaking the pair's vocabulary (t207's
                        // chip template, byte for byte); the layer stays
                        // aria-hidden and the keyboard's door remains the
                        // pairwise chip (t207's button). Fewer than two
                        // speaking overlays draw nothing — no pair, no
                        // territory, no lie.
                        // t210: the LANE doctrine — both rows assumed the
                        // sandbox's one-pair world; a second map (or pair)
                        // betraying in the SAME quarter would paint over
                        // the first bracket and cover its door, and a
                        // covered door is a lying door. Both rows now pack
                        // lane by lane (packLanes, one algorithm, two
                        // consumers): touching bands share a lane, truly
                        // colliding bands split upward, and the pair stack
                        // floats above however many local lanes exist.
                        // t203's painter, t210's lanes: one bracket per
                        // speaking overlay's weakest quarter — now PACKED
                        // lane by lane (packLanes, sorted by from) so maps
                        // betraying in the SAME quarter cannot paint over
                        // each other's doors. Distinct quarters share the
                        // bottom lane (the t203 geometry, byte for byte);
                        // a collision earns a lane one step up. The local
                        // stack grows UPWARD from 27.4, and the pair stack
                        // (t208) floats above however many local lanes
                        // exist.
                        const localBanded = overlays
                          .map((o) => ({ o, op: overlayProfiles[o.path] }))
                          .flatMap(({ o, op }) => {
                            if (!op || op.bins.length === 0) return [];
                            const w = weakestBand(localAgreement(profile.bins, op.bins));
                            if (!w) return []; // flat verdict: no address, no territory
                            return [{ o, w }];
                          });
                        const localOrder = [...localBanded].sort((a, b) => a.w.from - b.w.from || a.w.to - b.w.to);
                        const localLanes = packLanes(localOrder.map(({ w }) => w));
                        const localLaneOf = new Map(localOrder.map(({ o }, i) => [o.path, localLanes[i]]));
                        const localLaneCount = localLanes.length > 0 ? Math.max(...localLanes) + 1 : 0;
                        const bandBrackets = localBanded.map(({ o, w }) => {
                          const lane = localLaneOf.get(o.path) ?? 0;
                          const visiting = slicePos >= w.from && slicePos < w.to;
                          const centre = Math.round(((w.from + w.to) / 2) * 100) / 100;
                          return (
                            <rect
                              key={o.path}
                              data-band-bracket={o.name}
                              data-band-visiting={visiting ? "1" : "0"}
                              data-band-lane={lane}
                              x={(w.from * 100).toFixed(2)}
                              y={(27.4 - lane * 3.0).toFixed(1)}
                              width={((w.to - w.from) * 100).toFixed(2)}
                              height="2.6"
                              rx="0.4"
                              fill={o.color}
                              opacity={visiting ? "0.85" : "0.3"}
                              className="cursor-pointer transition-opacity duration-150 hover:opacity-85"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                applySliceIntent({ pos: centre });
                                flashProfileNote(`Plane moved to ${Math.round(centre * 100)}% — the centre of ${o.name}'s weakest quarter (${w.label})`);
                              }}
                            />
                          );
                        });
                        // t208's painter, t210's lanes: one bracket per
                        // addressed PAIR of speaking overlays — the
                        // identical derivation the pairwise chips drink
                        // from (line for line), now PACKED lane by lane
                        // (packLanes, sorted by from) so two pairs
                        // betraying in the SAME quarter cannot paint over
                        // each other's doors. The pair stack FLOATS above
                        // the local stack — its bottom lane starts one step
                        // above the topmost local lane; in the
                        // one-local-lane world that is exactly t208's
                        // y 24.4, byte for byte.
                        const pairList = pairwiseAgreement(
                          overlays
                            .map((o) => ({ name: o.name, bins: overlayProfiles[o.path]?.bins ?? [] }))
                            .filter((o) => o.bins.length > 0)
                        );
                        const pairBanded = pairList.flatMap((p) => {
                          if (!p.weakest) return []; // no address, no territory
                          return [{ p, w: p.weakest }];
                        });
                        const pairOrder = [...pairBanded].sort((a, b) => a.w.from - b.w.from || a.w.to - b.w.to);
                        const pairLanes = packLanes(pairOrder.map(({ w }) => w));
                        const pairLaneOf = new Map(pairOrder.map(({ p }, i) => [p, pairLanes[i]]));
                        const pairBaseY = 24.4 - (localLaneCount - 1) * 3.0;
                        const pairBrackets = pairBanded.map(({ p, w: pw }) => {
                          const lane = pairLaneOf.get(p) ?? 0;
                          const pcentre = Math.round(((pw.from + pw.to) / 2) * 100) / 100;
                          const pvisiting = slicePos >= pw.from && slicePos < pw.to;
                          return (
                            <rect
                              key={`${p.a}|${p.b}`}
                              data-pair-bracket={`${p.a}|${p.b}`}
                              data-pair-visiting={pvisiting ? "1" : "0"}
                              data-pair-lane={lane}
                              x={(pw.from * 100).toFixed(2)}
                              y={(pairBaseY - lane * 3.0).toFixed(1)}
                              width={((pw.to - pw.from) * 100).toFixed(2)}
                              height="2.4"
                              rx="0.4"
                              fill="currentColor"
                              opacity={pvisiting ? "0.85" : "0.3"}
                              className="cursor-pointer transition-opacity duration-150 hover:opacity-85"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                applySliceIntent({ pos: pcentre });
                                flashProfileNote(`Plane moved to ${Math.round(pcentre * 100)}% — the centre of the thinnest corroboration between ${p.a} and ${p.b} (${pw.label})`);
                              }}
                            >
                              <title>
                                The thinnest corroboration between {p.a} and {p.b} ({pw.label}) — press to move the plane to the band's centre
                              </title>
                            </rect>
                          );
                        });
                        return (
                          <>
                            <polygon points={`0,30 ${pts.join(" ")} 100,30`} fill="rgba(8,145,178,0.14)" />
                            <polyline
                              points={pts.join(" ")}
                              fill="none"
                              stroke="#0891b2"
                              strokeWidth="1.25"
                              vectorEffect="non-scaling-stroke"
                              strokeLinejoin="round"
                            />
                            <g aria-hidden="true">{bandBrackets}</g>
                            <g aria-hidden="true">{pairBrackets}</g>
                            <line
                              x1={slicePos * 100}
                              x2={slicePos * 100}
                              y1="1"
                              y2="30"
                              stroke="currentColor"
                              strokeWidth="1"
                              vectorEffect="non-scaling-stroke"
                              className="text-cyan-700/60 dark:text-cyan-300/60"
                            />
                            <circle cx={slicePos * 100} cy={playY} r="1.7" fill="#0891b2" opacity="0.35" />
                            <circle cx={slicePos * 100} cy={playY} r="0.8" fill="#22d3ee" />
                          </>
                        );
                      })()}
                    </svg>
                    {/* overlay terrains (t193): one thin self-scaled line per
                        comparison map, color-matched to its Layers swatch.
                        Read-only — the main strip above keeps every
                        interaction; these rows answer "does the half-map
                        agree with the full map on THIS axis?" at a glance. */}
                    {overlays.map((o) => {
                      const op = overlayProfiles[o.path];
                      if (!op || op.bins.length === 0) return null;
                      const n = op.bins.length;
                      const span = op.max - op.min || 1;
                      const pts = op.bins
                        .map(
                          (v, i) =>
                            `${((i / Math.max(1, n - 1)) * 100).toFixed(2)},${(9.4 - ((v - op.min) / span) * 8.2).toFixed(2)}`
                        )
                        .join(" ");
                      return (
                        <div key={o.path} className="flex items-center gap-1.5 pt-0.5">
                          <span
                            aria-hidden="true"
                            className="size-1.5 shrink-0 rounded-full ring-1 ring-black/15"
                            style={{ backgroundColor: o.color }}
                          />
                          <svg
                            viewBox="0 0 100 12"
                            preserveAspectRatio="none"
                            className="block h-3 min-w-0 flex-1 select-none rounded bg-background/25"
                            role="img"
                            aria-label={`Density landscape of overlay ${o.name} along the ${sliceAxis} axis — self-scaled, read-only`}
                            data-overlay-terrain={o.path}
                          >
                            <title>
                              {o.name} — mean ρ along {sliceAxis} ({n} bins, self-scaled). Where this line
                              disagrees with the main landscape, the maps disagree.
                            </title>
                            <polyline
                              points={pts}
                              fill="none"
                              stroke={o.color}
                              strokeWidth="1"
                              vectorEffect="non-scaling-stroke"
                              strokeLinejoin="round"
                              opacity="0.9"
                            />
                          </svg>
                        </div>
                      );
                    })}
                    {/* t198: the divergence earns an ADDRESS — one chip per
                        comparison map naming its WEAKEST quarter band (the
                        shared fraction scale cut into four, each correlated
                        independently). The global r can hide a band-local
                        betrayal; this chip is the street number of the
                        noise. Live-computed, nothing exported, nothing to
                        retire — and it simply does not exist when no
                        comparison map is speaking. */}
                    {(() => {
                      if (!profile) return null;
                      const spokenLocal = overlays
                        .map((o) => ({ name: o.name, bins: overlayProfiles[o.path]?.bins ?? [], color: o.color }))
                        .filter((o) => o.bins.length > 0);
                      if (spokenLocal.length === 0) return null;
                      return (
                        <div
                          className="flex flex-wrap items-center gap-1 pt-0.5"
                          data-local-row="1"
                          aria-label="Local shape agreement — the weakest quarter of each comparison map"
                        >
                          {spokenLocal.map((o) => {
                            const w = weakestBand(localAgreement(profile.bins, o.bins));
                            if (!w) return null;
                            // t202: the address earns a DOOR — the chip is
                            // now a real button. The band's from/to (the
                            // lib's machine address, never a parse of the
                            // label) centre the plane on the betrayal's
                            // depth; the 2D ortho browser rides the same
                            // intent event, so both rooms honour the jump.
                            const centre = Math.round(((w.from + w.to) / 2) * 100) / 100;
                            // t203: the reading loop closes — when the plane
                            // sits INSIDE this band the chip says so (brighter
                            // token ink + data-visiting), so navigation and
                            // reading are one state, not two instruments.
                            // text-foreground replaces (never joins) text-
                            // muted-foreground — same-specificity utilities
                            // resolve by stylesheet order, not class order.
                            const visiting = slicePos >= w.from && slicePos < w.to;
                            const jump = () => {
                              applySliceIntent({ pos: centre });
                              flashProfileNote(`Plane moved to ${Math.round(centre * 100)}% — the centre of ${o.name}'s weakest quarter (${w.label})`);
                            };
                            // t200: the agreement earns a CONTOUR — the
                            // sliding-window r profile drawn as a sparkline
                            // INSIDE the chip, stations left to right,
                            // dashed line at r=0, negative stations shaded
                            // (the betrayal's shape, not just its band)
                            const rp = rProfile(profile.bins, o.bins);
                            const stepW = 100 / Math.max(1, rp.rs.length);
                            // A flat window says NaN — and the drawing keeps
                            // the lib's promise: NaN stations are genuine
                            // HOLES. The line is segmented into runs of
                            // consecutive finite stations, so a flat stretch
                            // shows as a real gap — never a zero, never a
                            // bridge, and never invalid "x,NaN" bytes (SVG
                            // silently drops the whole polyline at the
                            // first one, truncating the contour mid-line).
                            const runs: string[][] = [];
                            let cur: string[] = [];
                            rp.rs.forEach((r, k) => {
                              if (!Number.isFinite(r)) {
                                cur = [];
                                return;
                              }
                              if (cur.length === 0) runs.push(cur);
                              cur.push(`${((k / Math.max(1, rp.rs.length - 1)) * 100).toFixed(2)},${(5 - r * 4.5).toFixed(2)}`);
                            });
                            return (
                              <button
                                key={o.name}
                                type="button"
                                data-local-chip={o.name}
                                onClick={jump}
                                title={`Local shape agreement for ${o.name}: the shared fraction scale cut into four quarters, each correlated independently; the sparkline traces the sliding-window r across the depth — gaps are flat windows (no shape to correlate), dashed line = r 0, red shading = negative stations. The global r can hide a localized betrayal — the weakest quarter is the address to inspect. Click to move the plane to the centre of that quarter — the address is a door.`}
                                aria-label={`Jump the plane to the centre of ${o.name}'s weakest quarter, ${w.label} — ${Math.round(centre * 100)}% on the ${sliceAxis} axis`}
                                data-visiting={visiting ? "1" : undefined}
                                className={`flex cursor-pointer items-center gap-1.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] tabular-nums outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${visiting ? "text-foreground" : "text-muted-foreground"}`}
                              >
                                <svg
                                  viewBox="0 0 100 10"
                                  preserveAspectRatio="none"
                                  className="h-2.5 w-14 shrink-0"
                                  role="img"
                                  aria-label={`Sliding-window agreement profile of ${o.name} across the depth — dashed line at r 0, red shading marks negative stations, gaps mark flat windows`}
                                  data-r-profile={o.name}
                                >
                                  <line x1="0" x2="100" y1="5" y2="5" stroke="currentColor" strokeWidth="0.5" strokeDasharray="3 3" opacity="0.55" />
                                  {rp.rs.map((r, k) =>
                                    r < 0 ? (
                                      <rect
                                        key={k}
                                        x={k * stepW}
                                        y={5}
                                        width={stepW}
                                        height={-r * 4.5}
                                        fill={STATUS_HEX.failed}
                                        opacity="0.3"
                                      />
                                    ) : null
                                  )}
                                  {runs.map((pts, i) => (
                                    <polyline
                                      key={i}
                                      points={pts.join(" ")}
                                      fill="none"
                                      stroke={o.color}
                                      strokeWidth="1"
                                      vectorEffect="non-scaling-stroke"
                                      strokeLinejoin="round"
                                    />
                                  ))}
                                </svg>
                                <span>
                                  {o.name} · weakest {w.label} · r {w.r.toFixed(2)} · {agreementVerdict(w.r)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                    {/* t196: the gold-standard number lives on the wall too —
                        one chip per PAIR of adopted terrains (half1 vs half2
                        is the FSC question: two independent reconstructions,
                        where they agree the density is real). Live-computed,
                        nothing exported, nothing to retire. */}
                    {(() => {
                      const spokenOverlays = overlays
                        .map((o) => ({ name: o.name, bins: overlayProfiles[o.path]?.bins ?? [] }))
                        .filter((o) => o.bins.length > 0);
                      if (spokenOverlays.length < 2) return null;
                      return (
                        <div
                          className="flex flex-wrap items-center gap-1 pt-0.5"
                          data-pairwise-row="1"
                          aria-label="Pairwise shape agreement between adopted comparison maps"
                        >
                          {pairwiseAgreement(spokenOverlays).map((p) => {
                            // t206: the pair's weakest band rides ON the chip —
                            // the same 2dp dialect the report's Depth column
                            // prints (one address, two dialects, one father);
                            // a pair without an address stays silent about it.
                            const pdepth = p.weakest ? ` · ${p.weakest.from.toFixed(2)}–${p.weakest.to.toFixed(2)}` : "";
                            // t207: the pair's address becomes a DOOR — a pair
                            // that owns a weakest band is a button (press it and
                            // the plane lands on the band's centre, the chip/
                            // bracket door's own algorithm and receipt dialect);
                            // a pair without an address stays a plain span (no
                            // address, no door, no lie). Visiting rides the same
                            // state as the local chip: when the plane is INSIDE
                            // the pair's band the chip's ink rises — navigation
                            // and reading are one state, not two instruments.
                            const pw = p.weakest;
                            const pcentre = pw ? Math.round(((pw.from + pw.to) / 2) * 100) / 100 : null;
                            const pvisiting = !!pw && slicePos >= pw.from && slicePos < pw.to;
                            const pjump = pw && pcentre !== null ? () => {
                              applySliceIntent({ pos: pcentre });
                              flashProfileNote(`Plane moved to ${Math.round(pcentre * 100)}% — the centre of the thinnest corroboration between ${p.a} and ${p.b} (${pw.label})`);
                            } : null;
                            const ptitle = `Shape agreement between ${p.a} and ${p.b}: Pearson r on the shared fraction scale. Two half-maps come from disjoint halves of the data — where they agree, the density is real (the question FSC asks).${pw ? ` Their thinnest corroboration sits between ${pw.from.toFixed(2)} and ${pw.to.toFixed(2)} of the depth (${pw.label}).` : ""}${pcentre !== null ? ` Click to move the plane to that band's centre.` : ""}`;
                            if (!pw || !pjump) {
                              return (
                                <span
                                  key={`${p.a}|${p.b}`}
                                  title={ptitle}
                                  className="rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] tabular-nums text-muted-foreground"
                                  data-pairwise-chip={`${p.a}|${p.b}`}
                                >
                                  {p.a} ↔ {p.b} · r {Number.isNaN(p.r) ? "—" : p.r.toFixed(2)} · {agreementVerdict(p.r)}{pdepth}
                                </span>
                              );
                            }
                            return (
                              <button
                                key={`${p.a}|${p.b}`}
                                type="button"
                                data-pairwise-chip={`${p.a}|${p.b}`}
                                onClick={pjump}
                                title={ptitle}
                                aria-label={`Jump the plane to the centre of the thinnest corroboration between ${p.a} and ${p.b}, ${pw.label} — ${pcentre !== null ? `${Math.round(pcentre * 100)}% on the ${sliceAxis} axis` : pw.label}`}
                                data-visiting={pvisiting ? "1" : undefined}
                                className={`flex cursor-pointer items-center gap-1.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] tabular-nums outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${pvisiting ? "text-foreground" : "text-muted-foreground"}`}
                              >
                                {p.a} ↔ {p.b} · r {Number.isNaN(p.r) ? "—" : p.r.toFixed(2)} · {agreementVerdict(p.r)}{pdepth}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()}
                    {/* t209: the legend — the panel teaches its own dialect.
                        One opt-in block that names every territory the strip
                        draws (the landscape, each map's betrayal in its own
                        colour, the pair's neutral ink, the playhead), the
                        equal-count knife that cuts the quarter bands, the
                        doors doctrine (every chip and bracket answers the
                        hand), and the paper's division of labour INCLUDING
                        the honest absence: the Comparison table carries no
                        Depth column because its address already lives in
                        the Local table (a depth printed twice has two
                        fathers). The swatches are the overlays' REAL colours
                        (the same hex the strip's brackets wear), so the
                        legend teaches with the instrument's own ink, never
                        a paraphrase of it. */}
                    {legendOpen && (
                      <div
                        id="profile-legend"
                        data-profile-legend="1"
                        className="rounded-md border border-warning/25 bg-warning/[0.06] px-2 py-1.5 text-[9px] font-mono leading-relaxed text-muted-foreground"
                      >
                        <div className="mb-1 flex items-center gap-1 text-[8.5px] font-bold tracking-wide text-warning-700 dark:text-warning-300">
                          <BookOpen className="size-2.5" aria-hidden="true" />
                          HOW TO READ THE ADDRESSES
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-start gap-1.5" data-legend-territory="landscape">
                            <span aria-hidden="true" className="mt-1 h-0.5 w-4 shrink-0 rounded-full bg-foreground" />
                            <span>
                              the landscape — mean ρ per plane along {sliceAxis}, contour-independent (it describes the whole map, not the current isosurface)
                            </span>
                          </div>
                          {overlays
                            .map((o) => ({ name: o.name, color: o.color, bins: overlayProfiles[o.path]?.bins ?? [] }))
                            .filter((o) => o.bins.length > 0)
                            .map((o) => (
                              <div key={o.name} className="flex items-start gap-1.5" data-legend-territory="overlay" data-legend-map={o.name}>
                                <span aria-hidden="true" className="mt-1 h-0.5 w-4 shrink-0 rounded-full" style={{ background: o.color }} />
                                <span>
                                  {o.name}&apos;s weakest quarter — where that map betrays the shared landscape, drawn on the strip in its own colour
                                </span>
                              </div>
                            ))}
                          {(() => {
                            const speaking = overlays.filter((o) => (overlayProfiles[o.path]?.bins ?? []).length > 0);
                            return speaking.length >= 2 ? (
                              <div className="flex items-start gap-1.5" data-legend-territory="pair">
                                <span aria-hidden="true" className="mt-1 h-0.5 w-4 shrink-0 rounded-full bg-foreground/45" />
                                <span>
                                  each pair&apos;s thinnest corroboration — measured between the two maps as their own landscape, wearing neither&apos;s colour (neutral ink, packed lane by lane so every door stays pressable)
                                </span>
                              </div>
                            ) : null;
                          })()}
                          <div className="flex items-start gap-1.5" data-legend-territory="playhead">
                            <span aria-hidden="true" className="mt-0.5 h-2.5 w-0.5 shrink-0 rounded-full bg-foreground" />
                            <span>
                              the playhead — the plane you are looking at. Every chip and every bracket is a DOOR: press one and the plane lands on that band&apos;s centre (the keyboard presses the chips, the hand may press any paint)
                            </span>
                          </div>
                          <div data-legend-knife="1" className="pt-0.5">
                            Q1–Q4 cut the 0–100% depth scale by an EQUAL-COUNT KNIFE: each quarter holds the same number of measured planes, so a weak quarter names a real place, not a sparse one. A flat quarter earns no address — the honest dash answers.
                          </div>
                          <div data-legend-tables="1">
                            the report&apos;s tables divide the labour — Comparison summarizes (one global r per map) · Local addresses (the weakest quarter, quoted as depth) · Pairwise corroborates (each pair as its own two maps). The Comparison table carries NO Depth column: its address already lives in the Local table — a depth printed twice has two fathers and drifts apart.
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1 text-[9px] font-mono tabular-nums text-muted-foreground">
                      <span className="shrink-0">
                        mean ρ along {sliceAxis} · {profile.bins.length} bins
                        {profile.native !== profile.bins.length ? ` (pooled from ${profile.native})` : ""}
                      </span>
                      <div
                        className="flex min-w-0 flex-wrap items-center justify-end gap-1.5"
                        data-csv-carrier="profile"
                        data-csv={lastProfileCsv ?? undefined}
                        data-md={lastProfileReport ?? undefined}
                      >
                        {/* t191 export — the landscape's numbers can leave; ONE
                            builder feeds both doors and the data-csv observation
                            attribute. The attribute rides this ALWAYS-ATTACHED
                            group, not the 4-second note: retirement is observable
                            at any observer speed (attr removed = retired). */}
                        <button
                          type="button"
                          onClick={() => void exportProfileCsv("copy")}
                          disabled={!profile}
                          aria-label={profile ? "Copy profile as CSV" : "Copy profile as CSV (no landscape profile yet)"}
                          title="Copy the density landscape (one row per bin) to the clipboard as CSV — falls back to a download when the clipboard is denied"
                          className="flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wide text-muted-foreground transition-colors hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <ClipboardCopy className="size-2.5" aria-hidden="true" />
                          Copy CSV
                        </button>
                        <button
                          type="button"
                          onClick={() => void exportProfileCsv("download")}
                          disabled={!profile}
                          aria-label={profile ? "Download profile as CSV" : "Download profile as CSV (no landscape profile yet)"}
                          title="Save the density landscape as map-profile-<axis>-<stamp>.csv — same bytes as the clipboard copy"
                          className="flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wide text-muted-foreground transition-colors hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <Download className="size-2.5" aria-hidden="true" />
                          Download CSV
                        </button>
                        {/* t195 report doors — the landscape's HUMAN twin (t194's
                            family). Violet accent marks the prose door against
                            the CSV's cyan machine door; same ONE-builder,
                            same carrier, same retirement honesty. */}
                        <button
                          type="button"
                          onClick={() => void exportProfileReport("copy")}
                          disabled={!profile}
                          aria-label={profile ? "Copy profile QC report" : "Copy profile QC report (no landscape profile yet)"}
                          title="Copy a human-readable QC summary (peak, trough, comparison-map agreement) to the clipboard as Markdown — falls back to a download when the clipboard is denied"
                          className="flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wide text-muted-foreground transition-colors hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <FileText className="size-2.5" aria-hidden="true" />
                          Copy Report
                        </button>
                        <button
                          type="button"
                          onClick={() => void exportProfileReport("download")}
                          disabled={!profile}
                          aria-label={profile ? "Download profile QC report" : "Download profile QC report (no landscape profile yet)"}
                          title="Save the QC summary as map-qc-report-<axis>-<stamp>.md — same bytes as the clipboard copy"
                          className="flex items-center gap-0.5 rounded-full bg-muted px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wide text-muted-foreground transition-colors hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <Download className="size-2.5" aria-hidden="true" />
                          Download Report
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAllAxes((v) => !v)}
                          aria-pressed={showAllAxes}
                          aria-label="Toggle all-axis landscapes"
                          title="Show the density landscape of ALL three axes — click a ghost row to adopt that axis and jump there"
                          className={
                            "rounded-full px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                            (showAllAxes
                              ? "bg-cyan-600 text-white"
                              : "bg-muted text-muted-foreground hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300")
                          }
                        >
                          XYZ
                        </button>
                        <span>plane {voxelPlaneVoice(slicePos, sliceAxis, sliceAxDim)}</span>
                        {/* t209: the legend's door — the teaching toggle.
                            A real button (aria-expanded + aria-controls) so
                            the keyboard opens the lesson too; amber marks
                            the teaching door against the CSV's cyan and the
                            report's violet. Open state fills amber so the
                            reader always knows the lesson is showing. */}
                        <button
                          type="button"
                          onClick={() => setLegendOpen((v) => !v)}
                          aria-expanded={legendOpen}
                          aria-controls="profile-legend"
                          data-profile-legend-toggle="1"
                          aria-label="How to read the addresses"
                          title="Teach the depth dialect — what the strip's rows mean, what the equal-count cut is, why the Comparison table carries no Depth column"
                          className={
                            "flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[8.5px] font-bold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                            (legendOpen
                              ? "bg-warning-600 text-white"
                              : "bg-muted text-muted-foreground hover:bg-warning/15 hover:text-warning-700 dark:hover:text-warning-300")
                          }
                        >
                          <BookOpen className="size-2.5" aria-hidden="true" />
                          How to read
                        </button>
                      </div>
                    </div>
                    {showAllAxes ? (
                      <div className="space-y-1 border-t border-cyan-600/15 pt-1.5">
                        {(["x", "y", "z"] as const)
                          .filter((ax) => ax !== sliceAxis.toLowerCase())
                          .map((ax) => {
                            const sp = ghostMap[ax];
                            return sp ? (
                              <div key={ax} className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => applySliceIntent({ axis: ax.toUpperCase() as SliceAxis })}
                                  aria-label={`Adopt the ${ax.toUpperCase()} axis`}
                                  title={`Make ${ax.toUpperCase()} the active axis`}
                                  className="w-3.5 shrink-0 rounded bg-muted py-px font-mono text-[8px] font-bold text-muted-foreground transition-colors hover:bg-cyan-600/15 hover:text-cyan-700 dark:hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                >
                                  {ax.toUpperCase()}
                                </button>
                                <svg
                                  viewBox="0 0 100 10"
                                  preserveAspectRatio="none"
                                  className="block h-4 min-w-0 flex-1 cursor-crosshair touch-none select-none rounded bg-background/25 opacity-80 outline-none transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-slate-400/70"
                                  role="button"
                                  aria-label={`Ghost landscape of the ${ax.toUpperCase()} axis — click to adopt it and jump there, Enter to adopt in place, arrow keys to adopt and nudge`}
                                  tabIndex={0}
                                  onPointerDown={jumpToGhost(ax)}
                                  onKeyDown={onGhostKeyDown(ax)}
                                >
                                  <title>The {ax.toUpperCase()} axis' density landscape — click to inspect it, Enter to adopt it</title>
                                  {(() => {
                                    const n = sp.bins.length;
                                    const span = sp.max - sp.min || 1;
                                    const pts = sp.bins
                                      .map(
                                        (v, i) =>
                                          `${((i / Math.max(1, n - 1)) * 100).toFixed(2)},${(9.4 - ((v - sp.min) / span) * 7.4).toFixed(2)}`
                                      )
                                      .join(" ");
                                    return (
                                      <>
                                        <polygon points={`0,10 ${pts} 100,10`} fill="rgba(100,116,139,0.18)" />
                                        <polyline
                                          points={pts}
                                          fill="none"
                                          stroke="#64748b"
                                          strokeWidth="1"
                                          vectorEffect="non-scaling-stroke"
                                          strokeLinejoin="round"
                                        />
                                      </>
                                    );
                                  })()}
                                </svg>
                              </div>
                            ) : (
                              <div key={ax} className="flex items-center gap-1.5">
                                <span className="w-3.5 shrink-0 text-center font-mono text-[8px] font-bold text-muted-foreground/50">
                                  {ax.toUpperCase()}
                                </span>
                                <div
                                  className="h-4 min-w-0 flex-1 animate-pulse rounded bg-muted/50"
                                  aria-label={`Measuring the ${ax.toUpperCase()} axis landscape`}
                                />
                              </div>
                            );
                          })}
                      </div>
                    ) : null}
                    {profileExportNote ? (
                      <div
                        role="status"
                        aria-label="Profile export status"
                        className="pt-0.5 font-mono text-[9.5px] tabular-nums text-success"
                      >
                        {profileExportNote}
                      </div>
                    ) : null}
                  </div>
                ) : profileErr ? (
                  <p className="text-[9.5px] italic text-muted-foreground">density profile unavailable for this map</p>
                ) : (
                  <p className="text-[9.5px] italic text-muted-foreground/70">measuring the density landscape…</p>
                )}
              </div>
            )}
            {/* clip rows — one two-face slider per axis (only when on).
                t260 anchored the crop's box; t905 gave it HANDS: both
                languages answer to one interval editor — the rows read
                keptIntervalOf (whichever language speaks) and any drag
                mints/updates the live box; the old read-only readout
                retired, the numbers live in the rows. */}
            {clipOn && (
              <div className="mt-2.5 space-y-1.5 rounded-lg border border-violet-600/25 bg-violet-600/5 px-2.5 py-2">
                {clipStateRef.current.box ? (
                  <p className="flex items-center gap-1 text-[10px] font-semibold text-violet-700 dark:text-violet-300" data-testid="clip-box-readout">
                    <BoxSelect className="h-3 w-3 shrink-0" aria-hidden="true" />
                    kept box — drag any face to reshape
                  </p>
                ) : (
                  <p className="text-[10px] font-medium text-violet-700/80 dark:text-violet-300/80" data-testid="clip-slab-hint">
                    two faces per axis — drag either to keep a slab
                  </p>
                )}
                {(
                  [
                    ["X", 0],
                    ["Y", 1],
                    ["Z", 2],
                  ] as const
                ).map(([ax, axisIdx]) => {
                  const [lo, hi] = keptIntervalOf(clipStateRef.current, axisIdx);
                  const full = lo <= 0.001 && hi >= 0.999;
                  // t1120 — the slab speaks voxels: the kept extent's
                  // address rides the ONE formula (voxel-voice), null
                  // when the grid is unknown (the bare percent stays
                  // the honest fallback); full rows keep their —
                  const vox = full
                    ? null
                    : voxelIntervalReadout(lo, hi, clipBox()?.dims?.[axisIdx] ?? null);
                  return (
                    <div key={ax} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => applyClipAxisInterval(axisIdx, 0, 1)}
                        title={`Reset the ${ax} clip — both faces come off (full extent kept)`}
                        aria-label={`Reset ${ax} clip`}
                        className="w-4 shrink-0 rounded bg-violet-600/90 px-1 py-0.5 font-mono text-[10px] font-bold text-white transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        {ax}
                      </button>
                      <Slider
                        value={[lo, hi]}
                        min={0}
                        max={1}
                        step={0.01}
                        onValueChange={(v) => applyClipAxisInterval(axisIdx, v[0] ?? 0, v[1] ?? 1)}
                        aria-label={`Kept interval along the ${ax} axis — two faces; drag either to crop or slab the map`}
                        className="flex-1"
                      />
                      <span
                        className="w-24 shrink-0 text-right font-mono text-[10px] tabular-nums text-muted-foreground"
                        data-testid={`clip-interval-${ax.toLowerCase()}`}
                        title={vox ? `voxel planes ${vox} along ${ax.toLowerCase()}` : undefined}
                      >
                        {full ? (
                          "—"
                        ) : (
                          <>
                            {Math.round(lo * 100)}–{Math.round(hi * 100)}%
                            {vox && <span className="opacity-70"> · {vox}</span>}
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
                {clipStateRef.current.box && (
                  <button
                    type="button"
                    data-testid="clip-box-release"
                    onClick={() => applyClipIntent({ on: false })}
                    title="Release the kept box — the clip planes come off and the full map returns"
                    className="w-full rounded-md border border-violet-600/30 bg-background/60 px-2 py-1 text-[10px] font-medium text-violet-700 transition-colors hover:bg-violet-600/15 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    release the kept box
                  </button>
                )}
                {/* t254 — the crop, written out: the kept box downloads as a
                    standalone .mrc (the RELION box-subregion workflow). The
                    dims label is the server's own floor/ceil conversion, so
                    the file is exactly what the button says it is. */}
                {(() => {
                  const dims = exportDims();
                  return (
                    <button
                      type="button"
                      onClick={exportSubvolume}
                      disabled={!dims}
                      title="Download the kept box as a standalone MRC map — the RELION box-subregion workflow (crop a region of interest for focused processing)"
                      aria-label={dims ? `Export sub-volume (${dims[0]}×${dims[1]}×${dims[2]} vox)` : "Export sub-volume — set a crop box first"}
                      className="flex w-full items-center justify-center gap-1.5 rounded-md border border-violet-600/40 bg-violet-600/15 px-2 py-1 text-[10.5px] font-semibold text-violet-700 transition-colors hover:bg-violet-600/25 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <Download className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>export sub-volume</span>
                      <span className="font-mono text-[9.5px] font-normal tabular-nums opacity-80">
                        {dims ? `${dims[0]}×${dims[1]}×${dims[2]} vox` : "…"}
                      </span>
                    </button>
                  );
                })()}
                {/* t255 — the crop joins the pipeline: the kept box becomes a
                    real .mrc in the parent's SubVolumes/ folder AND a new
                    Import Map job wired by an edge — crop → focused
                    processing without leaving the viewer. */}
                {(() => {
                  const dims = exportDims();
                  return (
                    <button
                      type="button"
                      onClick={sendSubvolumeToJob}
                      disabled={!dims || sendBusy}
                      aria-busy={sendBusy}
                      data-testid="clip-send-job"
                      title="Send the kept box to a NEW Import Map job — the crop is materialized in this job's SubVolumes folder and wired into the workflow graph (box-subregion → focused refinement)"
                      className="flex w-full items-center justify-center gap-1.5 rounded-md border border-violet-600/40 bg-background/60 px-2 py-1 text-[10.5px] font-semibold text-violet-700 transition-colors hover:bg-violet-600/25 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {sendBusy ? (
                        <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
                      ) : (
                        <FilePlus2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      <span>{sendBusy ? "sending…" : "send to new job"}</span>
                      <span className="font-mono text-[9.5px] font-normal tabular-nums opacity-80">
                        {dims ? `→ Import Map` : "…"}
                      </span>
                    </button>
                  );
                })()}
                {clipSendNote && (
                  <p
                    data-testid="clip-send-note"
                    aria-live="polite"
                    className={
                      "rounded-md px-2 py-1 text-[10px] leading-snug " +
                      (clipSendNote.ok
                        ? "border border-success/30 bg-success/10 text-success-700 dark:text-success-300"
                        : "border border-danger-600/30 bg-danger-600/10 text-danger")
                    }
                  >
                    {clipSendNote.text}
                  </p>
                )}
                {/* t892 — the crop shelf: the SubVolumes/ folder as a working
                    surface. Every self-describing crop lists with its own
                    header geometry; "anchor" re-anchors the kept box (the
                    t260 anchored-box law — sliders stand down, wireframe,
                    2D tiles and export/send all follow), "download"
                    re-materializes exactly that crop (the round-trip law:
                    floor/ceil over the recomputed fractions returns the
                    same voxel ranges the header carries). No parent
                    geometry or a refused box = the row stays a provenance
                    line — the actions withhold, they never guess.
                    t893 — a crop-of-crop's row also speaks its provenance
                    ("cut from <parent>") when the two witnesses agree:
                    the name's stem chain AND both headers' start
                    arithmetic; every disagreement is silent, and a direct
                    crop of the map stays unmarked. */}
                <div
                  data-testid="crop-shelf"
                  className="mt-1.5 rounded-lg border border-violet-600/20 bg-violet-600/[0.04] px-2 py-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <Layers className="size-3 shrink-0 text-violet-600" aria-hidden="true" />
                    <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-300">recent crops</span>
                    <span
                      data-testid="crop-shelf-count"
                      className="font-mono text-[9.5px] tabular-nums text-muted-foreground"
                      title="Self-describing .mrc crops in this job's SubVolumes folder (newest first, 24 max — the Files tab lists every file)"
                    >
                      {cropShelf ? cropShelf.crops.length : "…"}
                    </span>
                    <button
                      type="button"
                      data-testid="crop-shelf-refresh"
                      onClick={() => void refreshCropShelf()}
                      title="Re-read the SubVolumes folder — a crop sent from another viewer or tab lands here"
                      aria-label="Refresh the recent-crops shelf"
                      className="ml-auto rounded p-0.5 text-muted-foreground transition-colors hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      <RefreshCcw className="size-3" aria-hidden="true" />
                    </button>
                  </div>
                  {cropShelf && cropShelf.crops.length === 0 && (
                    <p className="mt-1 text-[9.5px] leading-snug text-muted-foreground">
                      No crops yet — &quot;send to new job&quot; and the export button write here.
                    </p>
                  )}
                  {cropShelf && cropShelf.crops.length > 0 && (
                    <ul className="mt-1 space-y-0.5" aria-label="Recent sub-volume crops">
                      {cropShelf.crops.map((crop) => {
                        const box = cropFractionsOf(crop);
                        const cutFrom = cropParentName(crop, cropShelf.crops); // t893 — the two-witness provenance (null = silent, never a guess)
                        // t908 — the chain trail: each ancestor hop is the SAME two-witness law
                        // re-applied (cropChainOf), so the trail only shows what every pair of
                        // headers agreed on. Hops past the direct parent are their own doors —
                        // the same anchorCrop law, one click re-anchors THAT ancestor's box.
                        const cutChain = cutFrom ? cropChainOf(crop, cropShelf.crops) : [];
                        // t894 — the line is a DOOR (the t139 law: the map leads): the parent is a
                        // shelf sibling with its own anchor geometry, so the provenance line can
                        // walk UP the chain — one click re-anchors the PARENT's box through the same
                        // t260 applyClipBoxIntent law (sliders stand down, the family follows). A
                        // parent whose box refuses (a stale world) keeps the line plain text with
                        // the honest road-out — a door that cannot open says so, it never guesses.
                        const cutFromCrop = cutFrom ? cropShelf.crops.find((c) => c.name === cutFrom) : undefined;
                        const cutFromBox = cutFromCrop ? cropFractionsOf(cutFromCrop) : null;
                        return (
                          <li
                            key={crop.rel}
                            data-testid="crop-shelf-row"
                            className="rounded-md px-1 py-0.5 hover:bg-violet-600/10"
                          >
                            <div className="flex items-center gap-1.5">
                            <span
                              className="min-w-0 flex-1 truncate font-mono text-[9.5px] text-foreground/80"
                              title={`${crop.name} — ${fmtBytes(crop.bytes)}, cut ${new Date(crop.mtimeMs).toLocaleString()}`}
                            >
                              {crop.name}
                            </span>
                            <span
                              className="shrink-0 font-mono text-[9px] tabular-nums text-muted-foreground"
                              title="The crop's own dims and its voxel offset inside the map it was cut from (the header's start fields)"
                            >
                              {crop.dims[0]}×{crop.dims[1]}×{crop.dims[2]} @ {crop.start[0]},{crop.start[1]},{crop.start[2]}
                            </span>
                            <button
                              type="button"
                              data-testid="crop-shelf-anchor"
                              onClick={() => anchorCrop(crop)}
                              disabled={!box}
                              title={
                                box
                                  ? "Re-anchor the kept box on this crop — the clip planes jump to exactly this geometry (sliders stand down; export and send read the box)"
                                  : "No anchor geometry — this crop's box does not lie inside the map on display (a stale crop of a different map)"
                              }
                              aria-label={
                                box
                                  ? `Anchor the kept box on ${crop.name} (${crop.dims[0]}×${crop.dims[1]}×${crop.dims[2]} voxels)`
                                  : `Cannot anchor ${crop.name} — its box does not lie inside the map on display`
                              }
                              className="rounded p-0.5 text-violet-700 transition-colors hover:bg-violet-600/20 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                              <BoxSelect className="size-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              data-testid="crop-shelf-download"
                              onClick={() => downloadCrop(crop)}
                              disabled={!box}
                              title={
                                box
                                  ? "Download this crop as a standalone MRC map — exactly the box the header carries"
                                  : "No download geometry — this crop's box does not lie inside the map on display"
                              }
                              aria-label={
                                box
                                  ? `Download ${crop.name} as a standalone MRC map`
                                  : `Cannot download ${crop.name} — its box does not lie inside the map on display`
                              }
                              className="rounded p-0.5 text-violet-700 transition-colors hover:bg-violet-600/20 hover:text-violet-800 dark:text-violet-300 dark:hover:text-violet-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                              <Download className="size-3" aria-hidden="true" />
                            </button>
                            </div>
                            {cutFrom && (
                              <div
                                data-testid="crop-shelf-provenance"
                                className="mt-px flex items-center gap-1 pl-0.5 text-violet-700/60 dark:text-violet-300/60"
                                title={
                                  cutFromBox && cutFromCrop
                                    ? `The name's stem chain and both headers' start fields agree — this crop was cut from ${cutFrom}'s box. Click to walk up the chain: the parent's box anchors through the same law (its start answers in the grandparent's frame and the re-anchor math cancels it).${cutChain.length > 1 ? ` The trail rides ${cutChain.length} verified hops — every ancestor is its own door.` : ""}`
                                    : `The name's stem chain and both headers' start fields agree — this crop was cut from ${cutFrom}'s box, but the parent's box does not lie inside the map on display, so the chain cannot be walked from here.${cutChain.length > 1 ? ` The trail still names ${cutChain.length} verified hops — the names are honest even where the doors stay shut.` : ""}`
                                }
                              >
                                <CornerDownRight className="size-2.5 shrink-0" aria-hidden="true" />
                                {cutFromBox && cutFromCrop ? (
                                  <button
                                    type="button"
                                    data-testid="crop-shelf-provenance-jump"
                                    onClick={() => anchorCrop(cutFromCrop)}
                                    className="min-w-0 truncate text-left text-[8.5px] leading-tight transition-colors hover:text-violet-800 dark:hover:text-violet-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                    title={`Anchor the kept box on ${cutFrom} — the parent crop's own geometry (walk up the crop chain)`}
                                    aria-label={`Walk up the crop chain — anchor the kept box on the parent crop ${cutFrom}`}
                                  >
                                    cut from{" "}
                                    <span className="font-mono underline decoration-dotted underline-offset-2">{cutFrom}</span>
                                  </button>
                                ) : (
                                  <span className="min-w-0 truncate text-[8.5px] leading-tight">
                                    cut from <span className="font-mono">{cutFrom}</span>
                                  </span>
                                )}
                                {cutChain.slice(1).map((hop) => {
                                  const hopCrop = cropShelf.crops.find((c) => c.name === hop);
                                  const hopBox = hopCrop ? cropFractionsOf(hopCrop) : null;
                                  return hopBox && hopCrop ? (
                                    <button
                                      key={hop}
                                      type="button"
                                      data-testid="crop-shelf-provenance-ancestor"
                                      onClick={() => anchorCrop(hopCrop)}
                                      className="min-w-0 shrink-0 truncate text-left text-[8.5px] leading-tight transition-colors hover:text-violet-800 dark:hover:text-violet-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                      title={`Anchor the kept box on ${hop} — the ancestor crop's own geometry (the chain's next hop up; its start answers in ITS parent's frame and the re-anchor math cancels it)`}
                                      aria-label={`Walk up the crop chain — anchor the kept box on the ancestor crop ${hop}`}
                                    >
                                      · itself cut from{" "}
                                      <span className="font-mono underline decoration-dotted underline-offset-2">{hop}</span>
                                    </button>
                                  ) : (
                                    <span key={hop} className="min-w-0 truncate text-[8.5px] leading-tight" title={`${hop} sits in the chain, but its box does not lie inside the map on display — the name is honest, the door is not open`}>
                                      · itself cut from <span className="font-mono">{hop}</span>
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                {/* flip/reset speak the slider language — in box mode the
                    readout's own release button is the honest control */}
                {!clipStateRef.current.box && (
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => applyClipIntent({ invert: !clipStateRef.current.invert })}
                    aria-pressed={clipInvert}
                    title={
                      clipInvert
                        ? "Planes crop from the − side — flip back to crop the + side"
                        : "Flip every plane to crop from the − side instead of the + side"
                    }
                    className={
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                      (clipInvert
                        ? "bg-violet-600 text-white"
                        : "bg-muted text-muted-foreground hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300")
                    }
                  >
                    flip side
                  </button>
                  <button
                    type="button"
                    onClick={() => applyClipIntent({ x: 1, y: 1, z: 1 })}
                    className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground transition-colors hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    reset all
                  </button>
                </div>
                )}
              </div>
            )}
            {/* t661 — the oblique cut's 3D chip: the mirror is LIVE here —
                the readout speaks exactly what commitClip obeys, so the
                viewer and the 2D block never disagree about the plane.
                flip retints which half-space survives; × retires the cut. */}
            {obliqueClip.on && phase === "ready" && (
              <div
                data-testid="clip-oblique-chip"
                data-clip-oblique="on"
                className="mt-2.5 flex items-center gap-1.5 rounded-lg border border-violet-600/25 bg-violet-600/5 px-2.5 py-2"
              >
                <Scissors className="size-3.5 shrink-0 text-violet-600" aria-hidden="true" />
                <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-300">3D cut</span>
                <span
                  data-testid="clip-oblique-readout"
                  className="truncate font-mono text-[10px] tabular-nums text-muted-foreground"
                  title="The plane the isosurface opens along — mirrored live from the oblique section block (θ polar · φ azimuth · offset · depth in voxels along the normal)"
                >
                  θ {obliqueClip.theta}° · φ {obliqueClip.phi}° · {obliqueOffsetPctVoice(obliqueClip.offset)}{obliqueDepthSuffix()}
                </span>
                <span className="ml-auto flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    data-testid="clip-oblique-flip"
                    onClick={() => applyObliqueClipIntent({ invert: !obliqueClipRef.current.invert })}
                    aria-pressed={obliqueClip.invert}
                    title={
                      obliqueClip.invert
                        ? "The surface keeps the +n side — flip back to keep the camera-facing half"
                        : "The surface keeps the −n (camera-facing) half — flip to keep the other side"
                    }
                    className={
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring " +
                      (obliqueClip.invert
                        ? "bg-violet-600 text-white"
                        : "bg-muted text-muted-foreground hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300")
                    }
                  >
                    flip
                  </button>
                  <button
                    type="button"
                    data-testid="clip-oblique-clear"
                    onClick={() => applyObliqueClipIntent({ on: false })}
                    aria-label="Remove the oblique cut"
                    title="Remove the oblique cut — the full isosurface returns (the 2D block's ✂ goes dark with it)"
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-violet-600/15 hover:text-violet-700 dark:hover:text-violet-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              </div>
            )}
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
              <span className="font-mono">{SIGMA_MIN}σ</span>
              <span className="hidden truncate sm:inline">
                {invertedNote
                  ? "inverted map detected — contouring the negative side"
                  : sliceOn
                    ? "cross-section shares the contour level — drag the slider to sweep the box"
                    : clipStateRef.current.box
                      ? "viewing the anchored box — release it to edit the clip planes"
                      : clipOn
                        ? "clip crops into the box — drag the highlighted faces or the X/Y/Z sliders; flip side crops the other half"
                        : "drag rotate · scroll zoom · right-drag pan"}
              </span>
              <span className="font-mono">{SIGMA_MAX}σ</span>
            </div>
          </div>
        </div>
      )}

      {/* turntable recording badge — DOM overlay only, never enters the
          captured video; cancel discards the partial clip */}
      {spin === "recording" && (
        <div
          className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-md bg-red-600/90 px-2 py-1 text-[10px] font-semibold text-white shadow-sm"
          data-testid="turntable-rec-badge"
        >
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-2 animate-ping rounded-full bg-white opacity-75 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2 rounded-full bg-white" />
          </span>
          {gifEnc ? (
            // encode tail: the WebM is already on disk, frames are turning
            // into GIF palettes — progress reads as a fraction, not a timer
            <span className="font-mono tabular-nums" data-testid="turntable-gif-progress">
              GIF {gifEnc.done}/{gifEnc.total}
            </span>
          ) : (
            <>
              <span className="font-mono tabular-nums">
                REC {Math.floor(spinElapsed / 60)}:{String(spinElapsed % 60).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => {
                  spinCancelRef.current = true;
                }}
                className="ml-0.5 rounded px-1 text-[9px] font-medium transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                aria-label="Cancel the turntable recording (partial clip is discarded)"
              >
                cancel
              </button>
            </>
          )}
        </div>
      )}

      {/* corner actions */}
      {phase === "ready" ? (
        <div className="absolute right-3 top-3 z-10 flex gap-1.5">
          {/* overlay maps (compare) — layered volumes from the same job */}
          <Popover
            open={layersOpen}
            onOpenChange={(open) => {
              setLayersOpen(open);
              if (open) loadMapChoices();
            }}
          >
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="relative size-8 rounded-lg shadow-sm transition-colors"
                aria-label={`Overlay maps — ${overlays.length} active`}
                title="Overlay maps — compare other volumes from this job (half-maps, masked, classes)"
              >
                <Layers className="size-4" />
                {overlays.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-3.5 items-center justify-center rounded-full bg-primary text-[9px] font-bold leading-none text-primary-foreground shadow-sm">
                    {overlays.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-72 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto nice-scroll p-2"
              data-canvas-ui="layers-popover"
              onKeyDown={onEscapeClose(() => setLayersOpen(false))}
            >
              <p className="px-1 pb-1 text-[11px] font-semibold">Overlay maps</p>
              <p className="px-1 pb-1.5 text-[10px] leading-tight text-muted-foreground">
                Layer other volumes from this job over the main map — half-maps, masked maps, classes.
              </p>

              {/* active overlays */}
              {overlays.length > 0 && (
                <div className="mb-1 space-y-1">
                  {overlays.map((o) => (
                    <div
                      key={o.path}
                      className="rounded-md border bg-muted/40 px-2 py-1.5"
                      data-testid={`overlay-row-${o.path}`}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className={cn(
                            "size-2.5 shrink-0 rounded-full ring-1 ring-black/10 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:scale-125",
                            colorPickerFor === o.path && "scale-125 ring-2 ring-ring ring-offset-1 ring-offset-card"
                          )}
                          style={{ backgroundColor: o.color }}
                          onClick={() =>
                            setColorPickerFor((p) => (p === o.path ? null : o.path))
                          }
                          aria-label={`Color for ${o.name} — open swatches`}
                          aria-expanded={colorPickerFor === o.path}
                          title="Change this map's color"
                        />
                        <span className="min-w-0 flex-1 truncate text-xs font-medium" title={o.path}>
                          {o.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => void removeOverlay(o.path)}
                          className="flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          aria-label={`Remove overlay ${o.name}`}
                          title="Remove overlay"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      {colorPickerFor === o.path && (
                        <div className="mt-1.5 space-y-1.5 pl-4.5">
                          <div
                            className="flex items-center gap-1.5"
                            data-testid={`swatches-${o.path}`}
                            role="radiogroup"
                            aria-label={`Surface color for ${o.name}`}
                          >
                            {SWATCH_COLORS.map((c) => {
                              const active = c.toLowerCase() === o.color.toLowerCase();
                              return (
                                <button
                                  key={c}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  aria-label={`Set color ${c}`}
                                  onClick={() => {
                                    void setOverlayColor(o.path, c);
                                    setColorPickerFor(null);
                                  }}
                                  className={cn(
                                    "size-4 rounded-full ring-1 ring-black/15 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                                    active && "ring-2 ring-ring ring-offset-1 ring-offset-card"
                                  )}
                                  style={{ backgroundColor: c }}
                                />
                              );
                            })}
                          </div>
                          {/* free hex entry — live-applies once a full
                              #rrggbb is typed; Enter confirms, blur reverts
                              an invalid draft (styled destructive) */}
                          <div
                            className="flex items-center gap-2"
                            data-testid={`hex-row-${o.path}`}
                          >
                            <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                              custom
                            </span>
                            <HexSwatchInput
                              color={o.color}
                              onCommit={(hex) => void setOverlayColor(o.path, hex)}
                            />
                          </div>
                        </div>
                      )}
                      <div className="mt-1 flex items-center gap-2 pl-4.5">
                        <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                          opacity
                        </span>
                        <Slider
                          value={[o.alpha]}
                          min={0.15}
                          max={1}
                          step={0.05}
                          onValueChange={([v]) => setOverlayAlpha(o.path, v)}
                          className="h-3 flex-1"
                          aria-label={`Opacity for ${o.name}`}
                        />
                        <span className="w-7 text-right font-mono text-[9px] text-muted-foreground">
                          {Math.round(o.alpha * 100)}%
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 pl-4.5">
                        <span
                          className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground"
                          title="Nudge this map's contour away from the shared σ slider — class maps have different statistics"
                        >
                          σ nudge
                        </span>
                        <Slider
                          value={[o.sigmaOffset]}
                          min={-1.5}
                          max={1.5}
                          step={0.05}
                          onValueChange={([v]) => setOverlaySigma(o.path, v)}
                          className="h-3 flex-1"
                          aria-label={`Sigma offset for ${o.name}`}
                        />
                        <span
                          className={cn(
                            "w-9 text-right font-mono text-[9px]",
                            o.sigmaOffset === 0 ? "text-muted-foreground" : "font-bold text-primary"
                          )}
                        >
                          {o.sigmaOffset >= 0 ? "+" : "−"}
                          {Math.abs(o.sigmaOffset).toFixed(2)}σ
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* available candidates */}
              <div className="border-t pt-1.5">
                <p className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
                  {overlays.length > 0 ? "More maps in this job" : "Maps in this job"}
                </p>
                {choicesLoading || mapChoices === null ? (
                  <div className="flex items-center gap-2 px-1.5 py-2 text-[11px] text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" />
                    Scanning job outputs…
                  </div>
                ) : mapChoices.length === 0 ? (
                  <p className="px-1.5 py-2 text-[11px] leading-tight text-muted-foreground">
                    No other maps in this job's outputs yet — half-maps, masked maps or class maps
                    appear here once the job (or a follow-up) produces them.
                  </p>
                ) : (
                  <div className="max-h-44 space-y-0.5 overflow-y-auto">
                    {mapChoices.map((c) => {
                      const active = overlays.some((o) => o.path === c.path);
                      const busy = overlayBusy === c.path;
                      return (
                        <button
                          key={c.path}
                          type="button"
                          disabled={active || busy || overlayBusy !== null}
                          onClick={() => void addOverlay(c)}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md px-1.5 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                            active ? "opacity-50" : "hover:bg-muted",
                            "disabled:cursor-default"
                          )}
                          data-testid={`map-choice-${c.path}`}
                          title={active ? "Already overlaid" : c.path}
                        >
                          {busy ? (
                            <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" />
                          ) : (
                            <Plus
                              className={cn(
                                "size-3.5 shrink-0",
                                active ? "text-success-500" : "text-muted-foreground"
                              )}
                            />
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium leading-tight">
                              {c.label ?? c.name.replace(/\.[^.]+$/, "")}
                            </span>
                            <span className="block truncate font-mono text-[9px] leading-tight text-muted-foreground">
                              {c.name} · {fmtBytes(c.size)}
                            </span>
                          </span>
                          {active && <Check className="size-3.5 shrink-0 text-success-500" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <p className="border-t px-1 pb-0.5 pt-1.5 text-[10px] leading-tight text-muted-foreground">
                Overlays follow the contour σ slider — half-maps track the main map exactly;
                nudge σ per map when statistics differ. Exports list active overlays as a
                color legend in the figure footer.
              </p>
            </PopoverContent>
          </Popover>
          {/* figure export chip — resolution + caption, both persist per
              browser; the Camera capture and the figure footer follow them
              instantly */}
          <Popover open={exportOpen} onOpenChange={setExportOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className={cn(
                  "size-8 rounded-lg font-mono text-[10px] font-bold shadow-sm transition-colors",
                  caption.trim() && "border-primary/40 text-primary"
                )}
                aria-label={`Figure export: ${exportScale}×${caption.trim() ? ", custom caption set" : ""} — open to change`}
                title="Figure export — resolution (1×/2×/3×) and custom caption"
              >
                {exportScale}×
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-60 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto nice-scroll p-2"
              data-canvas-ui="export-scale-popover"
              onKeyDown={onEscapeClose(() => setExportOpen(false))}
            >
              <p className="px-1 pb-1 text-[11px] font-semibold">Export resolution</p>
              <div role="radiogroup" aria-label="Export resolution">
                {(
                  [
                    [1, "Native", "What you see is what you get — fastest"],
                    [2, "Supersampled", "2× the pixels — sharper figures on any display"],
                    [3, "Print", "3× — publications and deep zoom-ins, larger file"],
                  ] as const
                ).map(([v, label, desc]) => {
                  const active = exportScale === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={`export-scale-${v}`}
                      onClick={() => pickExportScale(v)}
                      className={cn(
                        "flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        active ? "bg-primary/10" : "hover:bg-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "mt-0.5 flex size-3.5 shrink-0 items-center justify-center rounded-full border",
                          active ? "border-primary" : "border-muted-foreground/40"
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full transition-transform",
                            active ? "scale-100 bg-primary" : "scale-0 bg-transparent"
                          )}
                        />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          {label}
                          <span className="font-mono text-[10px] text-muted-foreground">{v}×</span>
                        </span>
                        <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">
                          {desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {/* custom figure caption — replaces the default "CryoFlow —
                  <map>" footer title; persists per browser */}
              <div className="border-t px-1 pb-1 pt-1.5">
                <label
                  htmlFor="figure-caption"
                  className="flex items-center justify-between text-[11px] font-semibold"
                >
                  Figure caption
                  {caption.trim() && (
                    <button
                      type="button"
                      onClick={() => editCaption("")}
                      className="flex items-center gap-0.5 text-[9px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      aria-label="Reset caption to the default"
                      data-testid="caption-reset"
                    >
                      <X className="size-3" />
                      reset
                    </button>
                  )}
                </label>
                <textarea
                  id="figure-caption"
                  data-testid="figure-caption-input"
                  value={caption}
                  maxLength={CAPTION_MAX}
                  rows={2}
                  onChange={(e) => editCaption(e.target.value)}
                  placeholder={`Default: CryoFlow — ${name}`}
                  className="mt-1 w-full resize-none rounded-md border bg-background px-2 py-1 text-xs outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                />
                <p className="mt-0.5 text-[9px] leading-tight text-muted-foreground">
                  {caption.trim()
                    ? "Footer title uses line 1; extra lines become muted subtitle rows."
                    : "Optional — press Enter for a second caption line."}
                </p>
              </div>
              <p className="border-t px-1 pb-0.5 pt-1.5 text-[10px] leading-tight text-muted-foreground">
                Both apply to the next capture; the figure footer annotates them.
              </p>
            </PopoverContent>
          </Popover>
          <Button
            variant="secondary"
            size="icon"
            className={cn(
              "size-8 rounded-lg shadow-sm transition-colors",
              shot === "done" &&
                "border-success/40 text-success hover:text-success-600"
            )}
            onClick={() => runCapture("copy")}
            disabled={shot === "busy"}
            aria-label="Copy the current 3D figure to the clipboard"
            title={canCopyImageToClipboard() ? "Copy figure to clipboard — same composed PNG with footer, paste into slides/docs/chats" : "Copy figure to clipboard (falls back to download in this browser)"}
          >
            {shot === "busy" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : shot === "done" ? (
              <Check className="size-4" />
            ) : (
              <ClipboardCopy className="size-4" />
            )}
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className={cn(
              "size-8 rounded-lg shadow-sm transition-colors",
              shot === "done" &&
                "border-success/40 text-success hover:text-success-600"
            )}
            onClick={captureView}
            disabled={shot === "busy"}
            aria-label="Export the current 3D view as PNG"
            title={`Export view as PNG — ${exportScale}× ${exportScale > 1 ? "supersampled" : "native"}; contour / slice / clip state is annotated in the figure footer`}
          >
            {shot === "busy" ? (
              <Loader2 className="size-4 animate-spin" />
            ) : shot === "done" ? (
              <Check className="size-4" />
            ) : (
              <Camera className="size-4" />
            )}
          </Button>
          {/* turntable video — one full 360° camera loop recorded off the
              live canvas as WebM (MediaRecorder + mol* camera-spin anim) */}
          <Popover open={turntableOpen} onOpenChange={setTurntableOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className={cn(
                  "size-8 rounded-lg shadow-sm transition-colors",
                  spin === "recording" &&
                    "border-danger-500/40 text-danger-600 hover:text-danger-600 dark:text-danger-400"
                )}
                disabled={spin === "recording"}
                aria-label="Record a turntable video of the current view"
                title={`Turntable video — record one full 360° rotation of the current view as a WebM clip${gifOnRef.current ? " plus an animated GIF" : ""}`}
              >
                {spin === "recording" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Orbit className="size-4" />
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-60 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto nice-scroll p-2"
              data-canvas-ui="turntable-popover"
              onKeyDown={onEscapeClose(() => setTurntableOpen(false))}
            >
              {/* t828 — the door's law crosses the family: measured at a
                  1280×560 window this popover ran 28px past the fold (h 440
                  > the 411.6 Radix published), export-scale 18px at 470 —
                  the four toolbar siblings now wear the same cap the
                  bookmarks door got in t827. Dormant at desktop (all four
                  fit the 565 available); the last-resort pane on short
                  screens. */}
              <p className="px-1 pb-1 text-[11px] font-semibold">Turntable video</p>
              <p className="px-1 pb-1.5 text-[10px] leading-tight text-muted-foreground">
                Records one full 360° rotation around the current view as a .webm clip —
                the camera returns to where it started.
              </p>
              <div className="space-y-1">
                {[
                  { ms: 12000, label: "Slow", desc: "12 s / turn — smoothest" },
                  { ms: 8000, label: "Normal", desc: "8 s / turn — balanced" },
                  { ms: 5000, label: "Quick", desc: "5 s / turn — preview" },
                ].map((s) => {
                  const active = spinSpeedRef.current === s.ms;
                  return (
                    <button
                      key={s.ms}
                      type="button"
                      data-testid={`turntable-speed-${s.ms}`}
                      onClick={() => {
                        spinSpeedRef.current = s.ms;
                        try {
                          localStorage.setItem(SPIN_SPEED_KEY, String(s.ms));
                        } catch {
                          /* private mode — choice lives for this visit */
                        }
                        setSpinSpeedTick((t) => t + 1);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "flex w-full items-center justify-between rounded-md border px-2 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        active
                          ? "border-primary/50 bg-primary/10 text-primary"
                          : "bg-card text-foreground/90 hover:bg-muted"
                      )}
                    >
                      <span className="font-medium">{s.label}</span>
                      <span className="text-[9px] text-muted-foreground">{s.desc}</span>
                    </button>
                  );
                })}
              </div>
              {/* output size — 2× raises the GL pixelScale for the whole
                  recording so frames are supersampled, not upscaled */}
              <p className="px-1 pb-1 pt-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                Output size
              </p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { v: 1, label: "Native", desc: "1× — lightest" },
                  { v: 2, label: "2× super", desc: "sharper, heavier" },
                ].map((s) => {
                  const active = spinScaleRef.current === s.v;
                  return (
                    <button
                      key={s.v}
                      type="button"
                      data-testid={`turntable-scale-${s.v}`}
                      onClick={() => {
                        spinScaleRef.current = s.v;
                        try {
                          localStorage.setItem(SPIN_SCALE_KEY, String(s.v));
                        } catch {
                          /* private mode — choice lives for this visit */
                        }
                        setSpinScaleTick((t) => t + 1);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "flex flex-col items-start rounded-md border px-2 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        active
                          ? "border-primary/50 bg-primary/10 text-primary"
                          : "bg-card text-foreground/90 hover:bg-muted"
                      )}
                    >
                      <span className="font-medium">{s.label}</span>
                      <span className="text-[9px] text-muted-foreground">{s.desc}</span>
                    </button>
                  );
                })}
              </div>
              {/* animated GIF — the WebM keeps archival quality; the GIF is
                  the copy that actually gets embedded in slides/READMEs */}
              <p className="px-1 pb-1 pt-1.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                Animated GIF
              </p>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { v: "1", label: "Also export", desc: "480 px · ≤90 frames" },
                  { v: "0", label: "WebM only", desc: "skip the GIF encode" },
                ].map((s) => {
                  const active = gifOnRef.current === (s.v === "1");
                  return (
                    <button
                      key={s.v}
                      type="button"
                      data-testid={`turntable-gif-${s.v}`}
                      onClick={() => {
                        gifOnRef.current = s.v === "1";
                        try {
                          localStorage.setItem(SPIN_GIF_KEY, s.v);
                        } catch {
                          /* private mode — choice lives for this visit */
                        }
                        setGifOnTick((t) => t + 1);
                      }}
                      aria-pressed={active}
                      className={cn(
                        "flex flex-col items-start rounded-md border px-2 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                        active
                          ? "border-primary/50 bg-primary/10 text-primary"
                          : "bg-card text-foreground/90 hover:bg-muted"
                      )}
                    >
                      <span className="font-medium">{s.label}</span>
                      <span className="text-[9px] text-muted-foreground">{s.desc}</span>
                    </button>
                  );
                })}
              </div>
              <Button
                size="sm"
                className="mt-1.5 w-full gap-1.5"
                onClick={() => recordTurntable(spinSpeedRef.current)}
              >
                <Video className="size-3.5" />
                Record 360° loop
              </Button>
              <p className="border-t px-1 pb-0.5 pt-1.5 text-[10px] leading-tight text-muted-foreground">
                30 fps · WebM (VP9/VP8){gifOnRef.current ? " + animated GIF (480 px, ≤90 frames)" : ""} ·
                figure footer with caption + overlay legend burned in · speed, size and GIF choices are
                remembered.
              </p>
            </PopoverContent>
          </Popover>
          {/* t1145 — the camera-fit door's button face: re-frame on the
              scene's actual extent. The init fit has patience + a fallback
              chain (visible → whole-scene → Reset), but surfaces bake
              async and slices/clips change what is visible — the user can
              always re-ask. V key says the same verb. */}
          <Button
            variant="secondary"
            size="icon"
            className="size-8 rounded-lg shadow-sm"
            onClick={() => {
              void fitSceneCamera(pluginRef.current, FIT_PATIENCE.verb).catch(() => {});
            }}
            aria-label="Fit view to the density — frame the camera on the scene's extent"
            title="Fit view (V) — re-frame the camera on the scene: waits briefly for a fresh surface, falls back to the whole-scene sphere when everything is sliced away"
          >
            <ZoomIn className="size-4" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="size-8 rounded-lg shadow-sm"
            onClick={resetCamera}
            aria-label="Reset camera"
            title="Reset camera"
          >
            <RotateCw className="size-4" />
          </Button>
          {/* standard view orientations — swing to an axis without losing
              the current zoom; the grid doubles as a crash course in the
              box's shape (anisotropy reads instantly along each axis) */}
          <Popover open={presetsOpen} onOpenChange={setPresetsOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className="size-8 rounded-lg shadow-sm"
                aria-label="Standard view orientations — front, back, left, right, top, bottom"
                title="Standard views — axis-aligned orientations, zoom preserved"
              >
                <Axis3d className="size-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-52 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto nice-scroll p-2"
              data-canvas-ui="view-presets"
              onKeyDown={onEscapeClose(() => setPresetsOpen(false))}
            >
              <p className="px-1 pb-1 text-[11px] font-semibold">Standard views</p>
              <div className="grid grid-cols-3 gap-1">
                {VIEW_PRESETS.map((p, i) => (
                  <button
                    key={p.key}
                    type="button"
                    data-testid={`view-preset-${p.key}`}
                    onClick={() => applyViewPreset(p.dir, p.up)}
                    title={`${p.label} view (key ${i + 1})`}
                    className="relative rounded-md border bg-card px-1 py-1.5 text-[11px] font-medium text-foreground/90 transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {p.label}
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-0.5 font-mono text-[8px] leading-none text-muted-foreground/60"
                    >
                      {i + 1}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={resetCamera}
                className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed px-1 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <RotateCw className="size-3" />
                Default ¾ view
                <span aria-hidden="true" className="font-mono text-[8px] text-muted-foreground/60">
                  0
                </span>
              </button>
              <p className="border-t px-1 pb-0.5 pt-1.5 text-[10px] leading-tight text-muted-foreground">
                Keys 1–6 / 0 work too — swing to an axis, zoom stays put. V re-frames on the scene (fit); B quick-saves the current angle.
              </p>
            </PopoverContent>
          </Popover>
          {/* named camera poses — save the current orbit/zoom/target combo
              and fly back to it any time (per browser + job) */}
          <Popover
            open={bookmarksOpen}
            onOpenChange={(o) => {
              setBookmarksOpen(o);
              if (!o) setFromJobOpen(false); // stale counts must not survive a close
            }}
          >
            <PopoverTrigger asChild>
              <Button
                variant="secondary"
                size="icon"
                className={cn(
                  "size-8 rounded-lg shadow-sm transition-colors",
                  bookmarks.length > 0 &&
                    "border-primary/40 text-primary hover:text-primary"
                )}
                aria-label={`Camera view bookmarks${bookmarks.length ? ` — ${bookmarks.length} saved` : ""}`}
                title="View bookmarks — save the current angle and jump back to it any time"
              >
                <Bookmark className="size-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-64 max-h-[var(--radix-popover-content-available-height)] overflow-y-auto nice-scroll p-2"
              data-canvas-ui="camera-bookmarks"
              onKeyDown={onEscapeClose(() => setBookmarksOpen(false))}
            >
              {/* t827 — the door respects the screen it opens on: Radix
                  publishes the collision-settled space as
                  --radix-popover-content-available-height, and the door
                  caps itself to it. At desktop the natural height (~535px
                  worst case) fits and nothing scrolls; on a short or
                  mobile viewport the door becomes its own scroll pane —
                  the t824 mobile glance caught the worst case running
                  69px past the fold (bottom 736 > 667) with the help text
                  and the counter's band unreachable, even after the
                  footer's two-band cure and the pull-list's cap. The
                  inner lists keep their own caps; this is the last-resort
                  pane for the screen that cannot host the whole door. */}
              <p className="px-1 pb-1 text-[11px] font-semibold">View bookmarks</p>
              <p className="px-1 pb-1.5 text-[10px] leading-tight text-muted-foreground">
                Save the exact camera pose — orbit, zoom and target — and fly back to it later.
              </p>
              {/* t830 — the keymap grows kbd chips: a key that renders as a
                  key reads as a key (the t642 law). Same families as the
                  t829 prose, now scannable at chip speed; the lead-in span
                  keeps the SCOPE honest — these are viewer keys, not door
                  shortcuts, and the door must not imply otherwise. */}
              <div
                data-canvas-ui="door-keymap"
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-1 pb-1.5 text-[10px] leading-tight text-muted-foreground"
              >
                <span className="inline-flex items-center">While the viewer is open:</span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>[</Kbd>
                  <Kbd>]</Kbd>
                  <span className="ml-0.5">step the contour</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>F</Kbd>
                  <span className="ml-0.5">flips the side</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>X</Kbd>
                  <Kbd>Y</Kbd>
                  <Kbd>Z</Kbd>
                  <span className="ml-0.5">cut the section</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>,</Kbd>
                  <Kbd>.</Kbd>
                  <span className="ml-0.5">scrub it</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>C</Kbd>
                  <span className="ml-0.5">cut in 3D</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>J</Kbd>
                  <span className="ml-0.5">face the cut</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>A</Kbd>
                  <span className="ml-0.5">adopt the view</span>
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <Kbd>;</Kbd>
                  <Kbd>'</Kbd>
                  <span className="ml-0.5">depth</span>
                </span>
              </div>
              <div className="flex gap-1">
                <input
                  value={bookmarkName}
                  onChange={(e) => setBookmarkName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      saveBookmark();
                    }
                  }}
                  maxLength={40}
                  placeholder={bookmarks.length ? `Name view ${bookmarks.length + 1}…` : "Name this view…"}
                  aria-invalid={nameDupe}
                  aria-describedby={nameDupe ? "bm-name-dupe-hint" : undefined}
                  className={cn(
                    "h-7 min-w-0 flex-1 rounded-md border bg-background px-2 text-xs outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2",
                    nameDupe
                      ? "border-warning-500/70 focus-visible:border-warning-500 focus-visible:ring-warning/25"
                      : "focus-visible:border-ring focus-visible:ring-ring/30",
                  )}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-7 shrink-0 gap-1 px-2 text-[11px]"
                  onClick={saveBookmark}
                >
                  <Plus className="size-3" />
                  Save
                </Button>
              </div>
              {nameDupe && (
                <p
                  id="bm-name-dupe-hint"
                  className="mt-1 flex items-start gap-1 rounded border border-warning/30 bg-warning/10 px-1.5 py-1 text-[10px] leading-tight text-warning-700 dark:text-warning-400"
                >
                  <TriangleAlert className="mt-px size-3 shrink-0" />
                  <span>
                    “{bookmarkName.trim()}” is already in the list — saving adds a second view with this name.
                  </span>
                </p>
              )}
              <div ref={bmListRef} className="mt-1.5 max-h-44 space-y-0.5 overflow-y-auto pr-0.5 nice-scroll">
                {bookmarks.length === 0 ? (
                  <p className="px-1 py-2 text-center text-[10px] text-muted-foreground">
                    No bookmarks yet — set up a view, then save it (or press B to quick-save the current angle).
                  </p>
                ) : (
                  bookmarks.map((b) => {
                    const isRenaming = renamingId === b.id;
                    const thumb = b.thumb ? (
                      <img
                        src={b.thumb}
                        alt=""
                        aria-hidden="true"
                        className="h-8 w-11 shrink-0 rounded-[4px] border border-border/70 bg-zinc-950 object-cover"
                      />
                    ) : (
                      <span
                        className="flex h-8 w-11 shrink-0 items-center justify-center rounded-[4px] border border-border/70 bg-muted/50"
                        aria-hidden="true"
                      >
                        <Mountain className="size-3.5 text-muted-foreground/50" />
                      </span>
                    );
                    return (
                    <div
                      key={b.id}
                      className="group/bm flex items-center gap-1.5 rounded-md border bg-card p-1 pr-1 transition-colors hover:border-primary/40"
                    >
                      {isRenaming ? (
                        <span className="flex min-w-0 flex-1 items-center gap-2" data-testid={`bm-rename-${b.id}`}>
                          {thumb}
                          <input
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                e.currentTarget.blur(); // the ONE commit path
                              } else if (e.key === "Escape") {
                                renameCancelRef.current = true;
                                e.currentTarget.blur();
                              }
                            }}
                            onBlur={commitRename}
                            onClick={(e) => e.stopPropagation()}
                            maxLength={40}
                            aria-label={`Rename bookmark ${b.name}`}
                            placeholder="View name…"
                            className="h-6 min-w-0 flex-1 rounded-md border bg-background px-1.5 text-[11px] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                          />
                        </span>
                      ) : (
                      <button
                        type="button"
                        onClick={() => restoreBookmark(b)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        title={`Fly back to “${b.name}”`}
                      >
                        {thumb}
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-medium text-foreground/90 transition-colors group-hover/bm:text-primary">
                            {b.name}
                          </span>
                          <span className="block text-[9px] text-muted-foreground">
                            {new Date(b.ts).toLocaleString()}
                          </span>
                          {b.view && renderViewChips(b.view)}
                        </span>
                      </button>
                      )}
                      <span className="grid shrink-0 grid-rows-2 grid-flow-col gap-px">
                        <button
                          type="button"
                          onClick={() => updateBookmark(b)}
                          aria-label={`Update bookmark ${b.name} with the current view`}
                          title="Update — re-capture this bookmark from the current pose & optics"
                          className="rounded p-0.5 text-muted-foreground/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-muted hover:text-primary"
                        >
                          <RefreshCcw className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeBookmark(b.id)}
                          aria-label={`Delete bookmark ${b.name}`}
                          className="rounded p-0.5 text-muted-foreground/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-muted hover:text-destructive"
                        >
                          <X className="size-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => beginRename(b)}
                          aria-label={`Rename bookmark ${b.name}`}
                          title="Rename this view"
                          className="rounded p-0.5 text-muted-foreground/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-muted hover:text-primary"
                        >
                          <Pencil className="size-3" />
                        </button>
                        {/* t821 — save-as-copy: the grid's fourth face. The
                            copy freezes the SAVED pose (not the canvas) and
                            takes the first free "(copy)" name — variant
                            exploration without the delete-recreate dance. */}
                        <button
                          type="button"
                          onClick={() => duplicateBookmark(b)}
                          aria-label={`Duplicate bookmark ${b.name}`}
                          title="Save as copy — freezes this view's saved pose & optics into a new bookmark"
                          className="rounded p-0.5 text-muted-foreground/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-muted hover:text-primary"
                        >
                          <CopyPlus className="size-3" />
                        </button>
                        {/* t823 — the row's share: a link that carries THIS
                            row's SAVED pose & optics (the t821 freeze law
                            reaching the URL) with its own name riding the
                            payload — sharing a view no longer requires it
                            to be on the canvas right now. */}
                        <button
                          type="button"
                          onClick={() => copyRowViewLink(b)}
                          aria-label={`Copy view link for ${b.name}`}
                          title="Copy view link — anyone opening this URL lands on this saved pose & optics"
                          className="rounded p-0.5 text-muted-foreground/50 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-muted hover:text-primary"
                        >
                          <Link2 className="size-3" />
                        </button>
                      </span>
                    </div>
                    );
                  })
                )}
              </div>
              {/* export / import — saved views are work product; move the
                  whole setup between jobs, browsers or machines. t827 — the
                  footer is a TWO-BAND footer by construction: the file-ops
                  trio (+ the t823 divider) form band one, the share mouth
                  and the counter form band two; at the door's fixed w-64
                  the two bands wrap (the seats' nowrap keeps every label
                  whole — t824's worst-case read caught the counter clipped
                  and "Copy view link" folded into three lines), and if the
                  door ever grows the bands ride one row again. */}
              <div className="mt-1.5 flex flex-wrap items-center gap-y-1 border-t pt-1.5">
                <span className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={exportBookmarks}
                    aria-label="Export view bookmarks to a JSON file"
                    title="Export — download these views as a JSON file"
                    className="flex items-center gap-1 whitespace-nowrap rounded px-1 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <Download className="size-3" />
                    Export
                  </button>
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    aria-label="Import view bookmarks from JSON files"
                    title="Import — merge views from one or more JSON files into this job"
                    className="flex items-center gap-1 whitespace-nowrap rounded px-1 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <Upload className="size-3" />
                    Import
                  </button>
                  <button
                    type="button"
                    onClick={toggleFromJob}
                    aria-expanded={fromJobOpen}
                    aria-label="Import view bookmarks from another job"
                    title="From job — pull saved views straight from another job in this project"
                    className={cn(
                      "flex items-center gap-1 whitespace-nowrap rounded px-1 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                      fromJobOpen && "bg-muted text-foreground",
                    )}
                  >
                    <FolderOpen className="size-3" />
                    From job
                  </button>
                  {/* t823 — the footer's glance detail: the file-ops group
                      (Export / Import / From job) and the share gesture are
                      different KINDS of mouth — a hairline divider lets the
                      eye sort them before the hand does. It rides band
                      one's tail: at the wrap point it marks where the
                      file-ops band ends, not where the share begins. */}
                  <span aria-hidden="true" className="mx-0.5 h-4 w-px shrink-0 bg-border/70" />
                </span>
                {/* t822 — the share door: the current pose rides inside the
                    URL itself, so a colleague opens the exact view with one
                    paste — no account, no bookmark row, no file to pass */}
                <span className="ml-auto flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void copyViewLink()}
                    aria-label="Copy view link — share the current pose as a URL"
                    title="Copy view link — anyone opening this URL lands on this exact pose & optics"
                    className="flex items-center gap-1 whitespace-nowrap rounded px-1 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <ClipboardCopy className="size-3" />
                    Copy view link
                  </button>
                  <span className="font-mono text-[9px] tabular-nums text-muted-foreground/60" aria-hidden="true">
                    {bookmarks.length}/8
                  </span>
                </span>
              </div>
              {fromJobOpen && (
                <div
                  className="mt-1 max-h-40 overflow-y-auto rounded-md border bg-muted/30 p-1 pr-1.5 nice-scroll"
                  data-canvas-ui="from-job-list"
                >
                  {/* t827 — the shelf's sibling gets the shelf's own cap:
                      the main list scrolls at max-h-44, but this list grew
                      rows uncapped — an 8-job project pushed the whole
                      door past the viewport bottom (the help text and the
                      counter's band were unreachable at BOTH widths). A
                      capped, scrollable pull-list keeps the worst-case
                      door inside the screen it opens on. */}
                  <p className="px-1 pb-1 text-[9px] font-medium leading-tight text-muted-foreground">
                    Pull views from another job in this project
                  </p>
                  {fromJobRows()}
                </div>
              )}
              <p className="px-1 pb-0.5 pt-1 text-[10px] leading-tight text-muted-foreground">
                Saves the full view — pose, contour σ, slice and clip. Update re-captures from the current view · B quick-saves · synced per job.
              </p>
            </PopoverContent>
          </Popover>
        </div>
      ) : null}

      {/* import preview — sources are parsed up front and shown as a
          grouped checklist; nothing lands in the job until Import is
          confirmed. File and job sources MIX in one dialog. */}
      {importPreview ? (
        <Dialog open onOpenChange={(o) => { if (!o) closeImport(); }}>
          <DialogContent
            className="sm:max-w-md"
            onKeyDown={onEscapeClose(closeImport)}
          >
            <DialogHeader>
              <DialogTitle>Import views</DialogTitle>
              <DialogDescription>
                {importTotalEntries} of {importTotalRaw} entr{importTotalRaw === 1 ? "y" : "ies"} parsed
                across {importPreview.sources.length} source{importPreview.sources.length === 1 ? "" : "s"} — tick what lands in this job.
              </DialogDescription>
            </DialogHeader>

            {/* pick summary + bulk actions — "free" means still-tickable
                (capacity minus saved minus already ticked), not raw slots */}
            <div className="flex items-center gap-2">
              <span className="mr-auto font-mono text-[10px] tabular-nums text-muted-foreground">
                {importPreview.picked.size} ticked · {Math.max(0, importRoom - importPreview.picked.size)} free slot{Math.max(0, importRoom - importPreview.picked.size) === 1 ? "" : "s"}
              </span>
              <button
                type="button"
                onClick={selectAllPicked}
                title="Tick everything that fits (source order wins ties)"
                className="rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={clearPicked}
                title="Untick everything — locked rows re-enable as room frees up"
                className="rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                Clear
              </button>
            </div>

            {importRoom === 0 && (
              <p
                className="flex items-center gap-1.5 rounded-md border border-warning/40 bg-warning/10 px-2 py-1.5 text-[10px] leading-snug text-warning-800 dark:text-warning-200"
                role="status"
                data-canvas-ui="import-full-hint"
              >
                <TriangleAlert className="size-3 shrink-0" aria-hidden="true" />
                The list already has 8 saved views — delete one from the list to make room for these.
              </p>
            )}

            {/* grouped sources — file groups and job groups side by side */}
            {/* t803 — the views-found group gains the stop (the second-pass
                census): the container speaks for the keyboard. The t806
                audit re-walked the row debt this comment once carried: the
                entry rows are label+Checkbox pairs — the native form face,
                keyboard-reachable by the checkbox itself — so there was no
                div-click debt to cure; the old pointer-face note is
                retired by evidence, not by edits. */}
            <div
              tabIndex={0}
              className="max-h-72 space-y-2 overflow-y-auto pr-0.5 nice-scroll focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              role="group"
              aria-label="Views found across all sources"
            >
              {importGroups.map((g, gi) => {
                // per-source header accounting — standard tri-state
                // semantics: "checked" means every TICKABLE row of this
                // source is in (locked rows don't count — they were never
                // reachable), "indeterminate" means a partial pick. When the
                // list is full the unpicked rows are all locked, so the box
                // reads checked as soon as anything here is ticked, and a
                // source with nothing ticked disables its header entirely.
                const pickedInG = g.entries.reduce(
                  (a, _, i) => a + (importPreview.picked.has(g.base + i) ? 1 : 0),
                  0,
                );
                const tickableInG = importFull ? pickedInG : g.entries.length;
                const allIn = pickedInG > 0 && pickedInG === tickableInG;
                const someIn = pickedInG > 0 && pickedInG < tickableInG;
                const headerStuck = pickedInG === 0 && tickableInG === 0;
                const headerTitle = headerStuck
                  ? "The list is full and nothing from this source is ticked — untick a row or Clear first"
                  : allIn
                    ? `Untick all ${g.entries.length} view${g.entries.length === 1 ? "" : "s"} from this source`
                    : `Tick the views from this source${importFull ? " — only the free slots will fill" : ""}`;
                return (
                <div key={`${g.kind}-${g.label}-${gi}`} className="rounded-lg border bg-muted/20 p-1.5" data-canvas-ui="import-source-group">
                  <div className="flex items-center gap-1.5 px-0.5 pb-1">
                    <Checkbox
                      checked={allIn ? true : someIn ? "indeterminate" : false}
                      disabled={headerStuck}
                      onCheckedChange={() => {
                        if (allIn) untickSource(g.base, g.entries.length);
                        else tickSource(g.base, g.entries.length);
                      }}
                      aria-label={`Toggle all views from ${g.label}`}
                      title={headerTitle}
                      className="size-3.5"
                      data-canvas-ui="import-source-toggle"
                    />
                    {g.kind === "file" ? (
                      <FileJson className="size-3 shrink-0 text-running-600" aria-hidden="true" />
                    ) : (
                      <FolderOpen className="size-3 shrink-0 text-warning-600" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1 truncate text-[10px] font-semibold text-foreground/80" title={g.label}>
                      {g.label}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] tabular-nums text-muted-foreground" title={`${g.entries.length} importable of ${g.rawCount} entries in the source`}>
                      {g.entries.length}/{g.rawCount}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {g.entries.map((e, i) => {
                      const gi2 = g.base + i;
                      const picked = importPreview.picked.has(gi2);
                      const full = bookmarks.length + importPreview.picked.size >= 8;
                      const locked = full && !picked;
                      return (
                        <label
                          key={`${e.name}-${gi2}`}
                          className={cn(
                            "flex cursor-pointer items-start gap-2 rounded-md border p-1.5 transition-colors",
                            picked ? "border-primary/50 bg-primary/5" : "hover:bg-muted/40",
                            locked && "cursor-not-allowed opacity-45 hover:bg-transparent",
                          )}
                        >
                          <Checkbox
                            checked={picked}
                            disabled={locked}
                            onCheckedChange={() => togglePicked(gi2)}
                            className="mt-0.5"
                            aria-label={`Import “${e.name}”`}
                          />
                          {e.thumb ? (
                            <img
                              src={e.thumb}
                              alt=""
                              aria-hidden="true"
                              className="h-8 w-11 shrink-0 rounded-[4px] border border-border/70 bg-zinc-950 object-cover"
                            />
                          ) : (
                            <span
                              className="flex h-8 w-11 shrink-0 items-center justify-center rounded-[4px] border border-border/70 bg-muted/50"
                              aria-hidden="true"
                            >
                              <Mountain className="size-3.5 text-muted-foreground/50" />
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11px] font-medium text-foreground/90">{e.name}</span>
                            {e.view ? (
                              renderViewChips(e.view)
                            ) : (
                              <span className="mt-0.5 inline-block rounded bg-muted/80 px-1 py-px font-mono text-[8px] font-medium text-muted-foreground">
                                pose only
                              </span>
                            )}
                            <span className="block text-[9px] text-muted-foreground">{new Date(e.ts).toLocaleString()}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                );
              })}
            </div>

            {/* mix in more sources — the dialog is modal, so it carries its
                own adders; appended sources join the groups above */}
            <div className="rounded-lg border border-dashed p-1.5" data-canvas-ui="import-add-sources">
              <div className="flex items-center gap-1">
                <span className="mr-auto text-[10px] font-medium text-muted-foreground">Mix in more</span>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  title="Add views from one or more JSON files"
                  className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <FilePlus2 className="size-3" />
                  File
                </button>
                <button
                  type="button"
                  onClick={() => (addJobOpen ? setAddJobOpen(false) : openAddJob())}
                  aria-expanded={addJobOpen}
                  title="Add views from another job in this project"
                  className={cn(
                    "flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                    addJobOpen && "bg-muted text-foreground",
                  )}
                >
                  <FolderPlus className="size-3" />
                  From job
                </button>
              </div>
              {addJobOpen && (
                <div className="mt-1 rounded-md border bg-muted/30 p-1" data-canvas-ui="import-add-job-list">
                  {fromJobRows()}
                </div>
              )}
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <span className="mr-auto flex items-center font-mono text-[10px] tabular-nums text-muted-foreground">
                {bookmarks.length + importPreview.picked.size}/8 after import
              </span>
              <Button variant="ghost" size="sm" onClick={closeImport}>
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={importPreview.picked.size === 0}
                aria-label={
                  importPreview.picked.size === 0
                    ? "Import — nothing picked yet"
                    : `Import ${importPreview.picked.size} picked file${importPreview.picked.size === 1 ? "" : "s"}`
                }
                onClick={confirmImport}
              >
                Import{importPreview.picked.size > 0 ? ` ${importPreview.picked.size}` : ""}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {/* hidden multi-file input — lives at the COMPONENT ROOT on purpose:
          a Radix dialog auto-dismisses the popover beneath it, which would
          unmount a popover-scoped input and silently kill the in-dialog
          "Mix in more → File" button (its ref would go null) */}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        multiple
        className="hidden"
        onChange={(e) => void onImportFiles(e)}
        tabIndex={-1}
        aria-hidden="true"
      />

      {phase === "loading" && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-2.5 rounded-2xl border bg-background px-5 py-4 text-xs text-muted-foreground shadow-sm">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-running-600" aria-hidden="true" />
              <span aria-live="polite">{STAGE_LABEL[stage]}</span>
            </div>
            {/* thin stage progress: 4 dots, filled as stages complete */}
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {(["viewer", "plugin", "download", "scene"] as LoadStage[]).map((s) => (
                <span
                  key={s}
                  className={
                    "h-1 w-6 rounded-full transition-colors duration-300 " +
                    (s === stage ? "bg-running-600 animate-pulse" : sorder(s, stage) ? "bg-running-600/60" : "bg-border")
                  }
                />
              ))}
            </div>
            {slow && (
              <p className="max-w-xs text-center text-[10px] leading-relaxed">
                First open compiles the ~2 MB Mol* viewer bundle — this can take
                up to a minute on slower disks. It only happens once per page
                load; later opens are instant.
              </p>
            )}
          </div>
        </div>
      )}
      {phase === "error" && (
        <div className="absolute inset-0 z-20 overflow-auto bg-background p-4">
          <p className="mb-2 text-xs text-destructive">
            3D viewer unavailable ({error ?? "unknown error"}) — showing the central slice instead:
          </p>
          <MrcImage
            src={`/api/jobs/${jobId}/outputs/file?path=${encodeURIComponent(path)}&format=png&scale=large`}
            alt={`${name} central slice`}
            className="mx-auto max-w-md"
          />
        </div>
      )}
    </div>
  );
}
