// Formula Racing 3D — Instanced Trackside World, Landmarks & Start Gantry Props
import {
  Scene,
  MeshBuilder,
  Vector3,
  Color3,
  Matrix,
  Quaternion,
  PBRMaterial,
  StandardMaterial,
  DynamicTexture,
  Mesh,
  TransformNode
} from "@babylonjs/core";
import { Track } from "@/data/tracks";
import { Spline3D } from "@/lib/math/Spline3D";
import { buildCircuitLandmarks } from "@/lib/babylon/CircuitLandmarks";

export interface TrackPropsHandle {
  updateStartLights: (countdown: number | null) => void;
}

export interface TrackPropsOptions {
  propDensity?: number;
  isNight?: boolean;
  isWet?: boolean;
}

export function createTracksideProps(
  track: Track,
  spline: Spline3D,
  scene: Scene,
  root: TransformNode,
  barrierOffset: number,
  options: TrackPropsOptions = {}
): TrackPropsHandle {
  const density = Math.max(0.35, Math.min(1.0, options.propDensity ?? 1.0));
  const isNight = Boolean(options.isNight);
  const isWet = Boolean(options.isWet);
  const maxAnisotropy = Math.min(8, scene.getEngine().getCaps().maxAnisotropy || 1);

  const up = new Vector3(0, 1, 0);
  const pt = new Vector3();
  const tan = new Vector3();
  const nextTan = new Vector3();
  const side = new Vector3();
  const cross = new Vector3();

  // Shared materials
  const concreteMat = new PBRMaterial("propConcreteMat", scene);
  concreteMat.albedoColor = new Color3(0.46, 0.48, 0.50);
  concreteMat.roughness = 0.88;
  concreteMat.metallic = 0.02;

  const darkMetalMat = new PBRMaterial("propDarkMetalMat", scene);
  darkMetalMat.albedoColor = new Color3(0.14, 0.16, 0.19);
  darkMetalMat.metallic = 0.72;
  darkMetalMat.roughness = 0.44;

  const standRoofMat = new PBRMaterial("propStandRoofMat", scene);
  standRoofMat.albedoColor = new Color3(0.82, 0.84, 0.87);
  standRoofMat.metallic = 0.25;
  standRoofMat.roughness = 0.45;

  const sponsorBoardMat = new PBRMaterial("propSponsorMat", scene);
  sponsorBoardMat.metallic = 0.12;
  sponsorBoardMat.roughness = 0.55;
  const sponsorTex = new DynamicTexture("propSponsorTex", { width: 512, height: 128 }, scene);
  const sCtx = sponsorTex.getContext() as CanvasRenderingContext2D;
  if (sCtx) {
    sCtx.fillStyle = "#0f172a";
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.fillStyle = "#e10600";
    sCtx.fillRect(0, 0, 22, 128);
    sCtx.fillRect(490, 0, 22, 128);
    sCtx.fillStyle = "#f8fafc";
    sCtx.font = "900 44px sans-serif";
    sCtx.textAlign = "center";
    sCtx.textBaseline = "middle";
    sCtx.fillText("APEX MOTORSPORT", 256, 64);
    sponsorTex.update();
  }
  sponsorTex.anisotropicFilteringLevel = maxAnisotropy;
  sponsorBoardMat.albedoTexture = sponsorTex;

  // Helper to build a ThinInstance transform matrix from position, yaw, and scale
  const makeTransformMatrix = (pos: Vector3, yaw: number, sx = 1, sy = 1, sz = 1): Matrix => {
    const q = Quaternion.RotationAxis(up, yaw);
    return Matrix.Compose(new Vector3(sx, sy, sz), q, pos);
  };

  // =========================================================================
  // 1. Trackside Barrier Posts & Catch-Fence Arms (ThinInstance)
  // =========================================================================
  const postMaster = MeshBuilder.CreateBox("barrierPostMaster", { width: 0.14, height: 2.35, depth: 0.14 }, scene);
  postMaster.parent = root;
  postMaster.material = darkMetalMat;

  const postStep = Math.max(1, Math.round(6 / density));
  const postCount = Math.floor(420 / postStep) * postStep;
  for (let i = 0; i < 420; i += postStep) {
    const u = i / 420;
    spline.getPointAtToRef(u, pt);
    spline.getTangentAtToRef(u, tan);
    Vector3.CrossToRef(tan, up, side);
    side.normalize();
    const yaw = Math.atan2(tan.x, tan.z);

    const lPos = pt.add(side.scale(barrierOffset + 0.08));
    lPos.y += 1.15;
    postMaster.thinInstanceAdd(makeTransformMatrix(lPos, yaw));

    const rPos = pt.add(side.scale(-(barrierOffset + 0.08)));
    rPos.y += 1.15;
    postMaster.thinInstanceAdd(makeTransformMatrix(rPos, yaw));
  }
  void postCount;

  // =========================================================================
  // 2. Start / Finish Gantry with 5 Live Red/Green LED Light Pods
  // =========================================================================
  const gantryU = 0.004;
  const gPos = spline.getPointAt(gantryU);
  const gTan = spline.getTangentAt(gantryU);
  const gSide = Vector3.Cross(gTan, up).normalize();
  const gYaw = Math.atan2(gTan.x, gTan.z);
  const gantryWidth = Math.max(track.width + 6.2, barrierOffset * 2 + 1.0);

  const gantryGroup = new TransformNode("startGantryGroup", scene);
  gantryGroup.parent = root;
  gantryGroup.position.copyFrom(gPos);
  gantryGroup.rotation.y = gYaw;

  const leftPillar = MeshBuilder.CreateBox("gantryLeftPillar", { width: 0.48, height: 6.0, depth: 0.48 }, scene);
  leftPillar.parent = gantryGroup;
  leftPillar.position.set(gantryWidth * 0.5, 3.0, 0);
  leftPillar.material = darkMetalMat;

  const rightPillar = MeshBuilder.CreateBox("gantryRightPillar", { width: 0.48, height: 6.0, depth: 0.48 }, scene);
  rightPillar.parent = gantryGroup;
  rightPillar.position.set(-gantryWidth * 0.5, 3.0, 0);
  rightPillar.material = darkMetalMat;

  const crossBeam = MeshBuilder.CreateBox("gantryCrossBeam", { width: gantryWidth + 0.8, height: 0.95, depth: 0.72 }, scene);
  crossBeam.parent = gantryGroup;
  crossBeam.position.set(0, 5.75, 0);
  crossBeam.material = darkMetalMat;

  const gantrySign = MeshBuilder.CreatePlane("gantrySignFace", { width: gantryWidth - 1.2, height: 0.72 }, scene);
  gantrySign.parent = crossBeam;
  gantrySign.position.set(0, 0, -0.37);
  gantrySign.material = sponsorBoardMat;

  const gantrySignBack = MeshBuilder.CreatePlane("gantrySignBack", { width: gantryWidth - 1.2, height: 0.72 }, scene);
  gantrySignBack.parent = crossBeam;
  gantrySignBack.position.set(0, 0, 0.37);
  gantrySignBack.rotation.y = Math.PI;
  gantrySignBack.material = sponsorBoardMat;

  // 5 Gantry LED Light Pods hanging beneath crossbar
  const lightBox = MeshBuilder.CreateBox("gantryLightBar", { width: 3.4, height: 0.48, depth: 0.36 }, scene);
  lightBox.parent = gantryGroup;
  lightBox.position.set(0, 5.05, 0);
  lightBox.material = darkMetalMat;

  const podMats: StandardMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const podMat = new StandardMaterial(`gantryPodMat_${i}`, scene);
    podMat.diffuseColor = new Color3(0.08, 0.08, 0.1);
    podMat.emissiveColor = new Color3(0.02, 0.02, 0.02);
    podMat.specularColor = new Color3(0.1, 0.1, 0.1);
    podMats.push(podMat);

    const pod = MeshBuilder.CreateCylinder(`gantryPod_${i}`, { diameter: 0.26, height: 0.42, tessellation: 14 }, scene);
    pod.parent = lightBox;
    pod.rotation.x = Math.PI / 2;
    pod.position.set((i - 2) * 0.62, 0, 0);
    pod.material = podMat;
  }

  // =========================================================================
  // 3. Pit Wall, Pit Garages & Grandstands along Pit Straight
  // =========================================================================
  const pitStraightUs = [0.94, 0.965, 0.99, 0.015];
  const hasCustomPitWing = track.id === "silverstone";
  const hasCustomMainStand = track.id === "silverstone" || track.id === "suzuka";

  const pitBuildingMaster = hasCustomPitWing
    ? null
    : MeshBuilder.CreateBox("pitBuildingMaster", { width: 8.5, height: 5.2, depth: 16.0 }, scene);
  if (pitBuildingMaster) {
    pitBuildingMaster.parent = root;
    pitBuildingMaster.material = concreteMat;
    pitBuildingMaster.receiveShadows = true;
  }

  const grandstandMaster = hasCustomMainStand
    ? null
    : MeshBuilder.CreateBox("grandstandMaster", { width: 9.0, height: 6.5, depth: 20.0 }, scene);
  if (grandstandMaster) {
    grandstandMaster.parent = root;
    grandstandMaster.material = standRoofMat;
    grandstandMaster.receiveShadows = true;
  }

  for (const u of pitStraightUs) {
    spline.getPointAtToRef(u, pt);
    spline.getTangentAtToRef(u, tan);
    Vector3.CrossToRef(tan, up, side);
    side.normalize();
    const yaw = Math.atan2(tan.x, tan.z);

    if (pitBuildingMaster) {
      const pitPos = pt.add(side.scale(barrierOffset + 7.5));
      pitPos.y += 2.4;
      pitBuildingMaster.thinInstanceAdd(makeTransformMatrix(pitPos, yaw));
    }

    if (grandstandMaster) {
      const standPos = pt.add(side.scale(-(barrierOffset + 9.0)));
      standPos.y += 3.0;
      grandstandMaster.thinInstanceAdd(makeTransformMatrix(standPos, yaw));
    }
  }

  // Race Control Timing Tower near start line
  const towerPos = gPos.add(gSide.scale(barrierOffset + 6.8));
  const timingTower = MeshBuilder.CreateBox("timingTower", { width: 3.2, height: 14.0, depth: 3.2 }, scene);
  timingTower.parent = root;
  timingTower.position.set(towerPos.x, towerPos.y + 7.0, towerPos.z);
  timingTower.rotation.y = gYaw;
  timingTower.material = darkMetalMat;

  // =========================================================================
  // 4. Automatic Curvature-Based Brake Boards (150/100/50m) & TecPro Apex Barriers
  // =========================================================================
  const makeBoardMat = (label: string, accentHex: string) => {
    const tex = new DynamicTexture(`boardTex_${label}`, { width: 128, height: 64 }, scene);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    if (ctx) {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(0, 0, 128, 64);
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 14, 64);
      ctx.fillStyle = "#0f172a";
      ctx.font = "900 40px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 70, 34);
      tex.update();
    }
    tex.anisotropicFilteringLevel = maxAnisotropy;
    const mat = new PBRMaterial(`boardMat_${label}`, scene);
    mat.albedoTexture = tex;
    mat.roughness = 0.72;
    mat.metallic = 0.05;
    return mat;
  };

  const boardMats = [
    makeBoardMat("150", "#0f172a"),
    makeBoardMat("100", "#0f172a"),
    makeBoardMat("50", "#dc2626")
  ];

  // TecPro barrier blocks (alternating red/white)
  const tecProRedMat = new PBRMaterial("tecProRedMat", scene);
  tecProRedMat.albedoColor = new Color3(0.76, 0.12, 0.12);
  tecProRedMat.roughness = 0.62;
  tecProRedMat.metallic = 0.05;
  const tecProWhiteMat = new PBRMaterial("tecProWhiteMat", scene);
  tecProWhiteMat.albedoColor = new Color3(0.84, 0.86, 0.88);
  tecProWhiteMat.roughness = 0.62;
  tecProWhiteMat.metallic = 0.05;

  const tecProRedMaster = MeshBuilder.CreateBox("tecProRed", { width: 0.75, height: 0.85, depth: 2.6 }, scene);
  tecProRedMaster.parent = root;
  tecProRedMaster.material = tecProRedMat;

  const tecProWhiteMaster = MeshBuilder.CreateBox("tecProWhite", { width: 0.75, height: 0.85, depth: 2.6 }, scene);
  tecProWhiteMaster.parent = root;
  tecProWhiteMaster.material = tecProWhiteMat;

  // Scan spline for sharp corners (curvature spikes)
  const scanSteps = 200;
  const cornerCandidates: { u: number; sign: number; curvature: number }[] = [];
  for (let i = 0; i < scanSteps; i++) {
    const u = i / scanSteps;
    const uNext = (u + 0.015) % 1;
    spline.getTangentAtToRef(u, tan);
    spline.getTangentAtToRef(uNext, nextTan);
    Vector3.CrossToRef(tan, nextTan, cross);
    const curv = Math.abs(cross.y);
    if (curv > 0.24) {
      cornerCandidates.push({ u, sign: Math.sign(cross.y) || 1, curvature: curv });
    }
  }

  // Pick distinct braking zones spaced at least 0.08 apart in u
  const placedBrakeZones: number[] = [];
  for (const c of cornerCandidates) {
    if (placedBrakeZones.some((uPrev) => Math.min(Math.abs(uPrev - c.u), 1 - Math.abs(uPrev - c.u)) < 0.09)) {
      continue;
    }
    placedBrakeZones.push(c.u);

    // Place TecPro wall blocks on outer corner edge
    for (let k = -2; k <= 2; k++) {
      const tu = ((c.u + k * 0.004) % 1 + 1) % 1;
      spline.getPointAtToRef(tu, pt);
      spline.getTangentAtToRef(tu, tan);
      Vector3.CrossToRef(tan, up, side);
      side.normalize();
      const outerSide = -c.sign; // Outside of turn
      const bPos = pt.add(side.scale(outerSide * (barrierOffset - 0.5)));
      bPos.y += 0.45;
      const yaw = Math.atan2(tan.x, tan.z);
      if (Math.abs(k) % 2 === 0) {
        tecProRedMaster.thinInstanceAdd(makeTransformMatrix(bPos, yaw));
      } else {
        tecProWhiteMaster.thinInstanceAdd(makeTransformMatrix(bPos, yaw));
      }
    }

    // Place 150 / 100 / 50m boards preceding the corner apex
    const boardOffsets = [0.032, 0.022, 0.012];
    for (let b = 0; b < 3; b++) {
      const bu = ((c.u - boardOffsets[b]) % 1 + 1) % 1;
      spline.getPointAtToRef(bu, pt);
      spline.getTangentAtToRef(bu, tan);
      Vector3.CrossToRef(tan, up, side);
      side.normalize();
      const outerSide = -c.sign;
      const boardPos = pt.add(side.scale(outerSide * (barrierOffset + 0.45)));
      boardPos.y += 1.05;
      const board = MeshBuilder.CreatePlane(`brakeBoard_${placedBrakeZones.length}_${b}`, { width: 1.5, height: 0.78 }, scene);
      board.parent = root;
      board.position.copyFrom(boardPos);
      // Face oncoming driver (opposite tangent)
      board.rotation.y = Math.atan2(-tan.x, -tan.z);
      board.material = boardMats[b];
    }

    if (placedBrakeZones.length >= 6) break;
  }

  // =========================================================================
  // 4b. 3D DRS Zone Activation Boards & Tarmac Markers
  // =========================================================================
  if (Array.isArray(track.drsZones) && track.drsZones.length > 0) {
    const drsTex = new DynamicTexture("drsZoneBoardTex", { width: 256, height: 128 }, scene);
    const dCtx = drsTex.getContext() as CanvasRenderingContext2D;
    if (dCtx) {
      dCtx.fillStyle = "#064e3b";
      dCtx.fillRect(0, 0, 256, 128);
      dCtx.strokeStyle = "#10b981";
      dCtx.lineWidth = 8;
      dCtx.strokeRect(6, 6, 244, 116);
      dCtx.fillStyle = "#34d399";
      dCtx.font = "900 62px sans-serif";
      dCtx.textAlign = "center";
      dCtx.textBaseline = "middle";
      dCtx.fillText("DRS", 128, 66);
      drsTex.update();
    }
    drsTex.anisotropicFilteringLevel = maxAnisotropy;
    const drsBoardMat = new PBRMaterial("drsBoardMat", scene);
    drsBoardMat.albedoTexture = drsTex;
    drsBoardMat.emissiveColor = new Color3(0.06, 0.45, 0.25);
    drsBoardMat.roughness = 0.45;
    drsBoardMat.metallic = 0.1;

    const drsStripMat = new PBRMaterial("drsStripMat", scene);
    drsStripMat.albedoColor = new Color3(0.06, 0.72, 0.50);
    drsStripMat.emissiveColor = new Color3(0.04, 0.35, 0.22);
    drsStripMat.roughness = 0.6;
    drsStripMat.metallic = 0.0;

    track.drsZones.forEach((zone, idx) => {
      const zu = ((zone.start % 1) + 1) % 1;
      spline.getPointAtToRef(zu, pt);
      spline.getTangentAtToRef(zu, tan);
      Vector3.CrossToRef(tan, up, side);
      side.normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      // Tarmac DRS activation line across track width
      const drsLine = MeshBuilder.CreateBox(`drsLine_${idx}`, { width: track.width * 0.96, height: 0.02, depth: 0.45 }, scene);
      drsLine.parent = root;
      drsLine.position.set(pt.x, pt.y + 0.04, pt.z);
      drsLine.rotation.y = yaw;
      drsLine.material = drsStripMat;

      // Left & Right glowing DRS boards facing oncoming drivers
      for (const sSign of [-1, 1]) {
        const bPos = pt.add(side.scale(sSign * (barrierOffset + 0.35)));
        bPos.y += 1.45;
        const drsBoard = MeshBuilder.CreatePlane(`drsBoard_${idx}_${sSign > 0 ? "L" : "R"}`, { width: 1.9, height: 0.95 }, scene);
        drsBoard.parent = root;
        drsBoard.position.copyFrom(bPos);
        drsBoard.rotation.y = Math.atan2(-tan.x, -tan.z);
        drsBoard.material = drsBoardMat;
      }
    });
  }

  // =========================================================================
  // 5. Trackside Sponsor Hoardings & Night Floodlight Towers (ThinInstance)
  // =========================================================================
  const hoardingMaster = MeshBuilder.CreateBox("hoardingMaster", { width: 0.18, height: 1.1, depth: 6.0 }, scene);
  hoardingMaster.parent = root;
  hoardingMaster.material = sponsorBoardMat;

  const hoardingCount = Math.floor(24 * density);
  for (let i = 0; i < hoardingCount; i++) {
    const u = (i / hoardingCount + 0.03) % 1;
    spline.getPointAtToRef(u, pt);
    spline.getTangentAtToRef(u, tan);
    Vector3.CrossToRef(tan, up, side);
    side.normalize();
    const sgn = i % 2 === 0 ? 1 : -1;
    const hPos = pt.add(side.scale(sgn * (barrierOffset + 1.2)));
    hPos.y += 0.65;
    hoardingMaster.thinInstanceAdd(makeTransformMatrix(hPos, Math.atan2(tan.x, tan.z)));
  }

  if (isNight) {
    const floodPoleMaster = MeshBuilder.CreateCylinder("floodPoleMaster", { diameter: 0.35, height: 15.0, tessellation: 8 }, scene);
    floodPoleMaster.parent = root;
    floodPoleMaster.material = darkMetalMat;

    const floodHeadMat = new StandardMaterial("floodHeadMat", scene);
    floodHeadMat.diffuseColor = new Color3(1.0, 0.98, 0.94);
    floodHeadMat.emissiveColor = new Color3(2.2, 2.1, 1.9);
    const floodHeadMaster = MeshBuilder.CreateBox("floodHeadMaster", { width: 2.2, height: 0.85, depth: 0.65 }, scene);
    floodHeadMaster.parent = root;
    floodHeadMaster.material = floodHeadMat;

    const lightCount = Math.floor(28 * density);
    for (let i = 0; i < lightCount; i++) {
      const u = i / lightCount;
      spline.getPointAtToRef(u, pt);
      spline.getTangentAtToRef(u, tan);
      Vector3.CrossToRef(tan, up, side);
      side.normalize();
      const sgn = i % 2 === 0 ? 1 : -1;
      const yaw = Math.atan2(tan.x, tan.z);

      const pPos = pt.add(side.scale(sgn * (barrierOffset + 4.5)));
      pPos.y += 7.5;
      floodPoleMaster.thinInstanceAdd(makeTransformMatrix(pPos, yaw));

      const hPos = pPos.clone();
      hPos.y += 7.4;
      floodHeadMaster.thinInstanceAdd(makeTransformMatrix(hPos, yaw + (sgn > 0 ? -Math.PI * 0.5 : Math.PI * 0.5)));
    }
  }

  // =========================================================================
  // 6. Circuit-Specific Landmarks, Bridges, Gravel Traps & Regional Flora
  // =========================================================================
  buildCircuitLandmarks(track, spline, scene, root, {
    density,
    isNight,
    isWet,
    barrierOffset,
    maxAnisotropy,
    concreteMat,
    darkMetalMat,
    standRoofMat
  });

  return {
    updateStartLights: (countdown: number | null) => {
      for (let i = 0; i < podMats.length; i++) {
        const mat = podMats[i];
        if (countdown === null) {
          mat.emissiveColor.set(0.02, 0.02, 0.02);
        } else if (countdown === 0) {
          mat.emissiveColor.set(0.15, 2.2, 0.45);
        } else if (i < 4 - countdown) {
          mat.emissiveColor.set(2.4, 0.08, 0.05);
        } else {
          mat.emissiveColor.set(0.02, 0.02, 0.02);
        }
      }
    }
  };
}
