import { mat4 } from 'gl-matrix';
import { LIGHTING, TEXTURE_2D, TEXTURE_UNIT, type Color, type FixedFunction } from './vendor/ff/ff';
import { SceneNode } from './sceneNode';
import { createCharQuad, type FontAtlas } from './font';
import type { CameraMode } from './cameras';
import type { Mesh } from './mesh';

export interface HudState {
    cameraMode: CameraMode;
    score: number;
    power: number;
}

const orthoProj = mat4.create();
const orthoView = mat4.create();

function formatCameraText(mode: CameraMode): string {
    if (mode === 'THIRD_PERSON') return 'CAM: 3RA PERSONA';
    if (mode === 'TOP_DOWN') return 'CAM: CENITAL';
    return 'CAM: 1RA PERSONA';
}

export class Hud {
    private root = new SceneNode('hud_root');
    private cameraGroup = new SceneNode('hud_camera_group');
    private scoreGroup = new SceneNode('hud_score_group');
    private powerGroup = new SceneNode('hud_power_group');

    private lastCameraText = '';
    private lastScoreText = '';
    private lastPowerText = '';

    private charMeshes: Mesh[] = [];
    private charWidth = 0.042;
    private charHeight = 0.055;
    private charSpacing = 0.046;

    constructor(
        private gl: WebGL2RenderingContext,
        private atlas: FontAtlas
    ) {
        this.root.addChild(this.cameraGroup);
        this.root.addChild(this.scoreGroup);
        this.root.addChild(this.powerGroup);
    }

    private disposeCharMeshes(): void {
        for (const m of this.charMeshes) {
            if (m.vao) {
                this.gl.deleteVertexArray(m.vao);
            }
        }
        this.charMeshes = [];
    }

    private rebuildLine(
        group: SceneNode,
        text: string,
        startX: number,
        y: number,
        color: Color
    ): void {
        group.children = [];

        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === ' ') continue;

            const uv = this.atlas.glyphs.get(ch) ?? this.atlas.fallback;
            const quad = createCharQuad(this.gl, this.charWidth, this.charHeight, uv);
            this.charMeshes.push(quad);

            const charNode = new SceneNode(`char_${i}_${ch}`);
            charNode.mesh = quad;
            charNode.color = color;
            mat4.fromTranslation(charNode.localMatrix, [startX + i * this.charSpacing, y, 0]);
            group.addChild(charNode);
        }
    }

    private updateGroupPositions(group: SceneNode, baseX: number, topY: number): void {
        for (const child of group.children) {
            const match = /^char_(\d+)_/.exec(child.name);
            if (match) {
                const idx = Number(match[1]);
                mat4.fromTranslation(child.localMatrix, [baseX + idx * this.charSpacing, topY, 0]);
            }
        }
    }

    public update(hudState: HudState, aspect: number): void {
        const safeAspect = aspect > 0 ? aspect : 1;
        const left = safeAspect >= 1 ? -safeAspect : -1;
        const right = safeAspect >= 1 ? safeAspect : 1;
        const top = safeAspect >= 1 ? 1 : 1 / safeAspect;

        const topY = top - 0.11;
        const marginX = 0.05;

        const camText = formatCameraText(hudState.cameraMode);
        const scoreText = `PUNTOS: ${hudState.score}`;
        const powerText = `FUERZA: ${hudState.power}`;

        const changed =
            camText !== this.lastCameraText ||
            scoreText !== this.lastScoreText ||
            powerText !== this.lastPowerText;

        if (changed) {
            this.disposeCharMeshes();
            this.lastCameraText = camText;
            this.lastScoreText = scoreText;
            this.lastPowerText = powerText;
        }

        const camX = left + marginX;
        const scoreWidth = scoreText.length * this.charSpacing;
        const scoreX = -scoreWidth / 2;
        const powerWidth = powerText.length * this.charSpacing;
        const powerX = right - marginX - powerWidth;

        if (changed) {
            this.rebuildLine(this.cameraGroup, camText, camX, topY, [1, 1, 1, 1]);
            this.rebuildLine(this.scoreGroup, scoreText, scoreX, topY, [1, 0.92, 0.25, 1]);
            this.rebuildLine(this.powerGroup, powerText, powerX, topY, [1, 0.55, 0.2, 1]);
        } else {
            this.updateGroupPositions(this.cameraGroup, camX, topY);
            this.updateGroupPositions(this.scoreGroup, scoreX, topY);
            this.updateGroupPositions(this.powerGroup, powerX, topY);
        }

        this.root.updateWorldMatrix(null);
    }

    public render(ff: FixedFunction, aspect: number): void {
        const safeAspect = aspect > 0 ? aspect : 1;
        if (safeAspect >= 1) {
            mat4.ortho(orthoProj, -safeAspect, safeAspect, -1, 1, -1, 1);
        } else {
            const inv = 1 / safeAspect;
            mat4.ortho(orthoProj, -1, 1, -inv, inv, -1, 1);
        }
        mat4.identity(orthoView);

        this.gl.disable(this.gl.DEPTH_TEST);
        this.gl.enable(this.gl.BLEND);
        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
        ff.disable(LIGHTING);

        ff.setProjectionMatrix(orthoProj);
        ff.setViewMatrix(orthoView);

        this.gl.activeTexture(this.gl.TEXTURE0 + TEXTURE_UNIT);
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.atlas.texture);
        ff.enable(TEXTURE_2D);

        this.root.draw(this.gl, ff);

        ff.disable(TEXTURE_2D);
        this.gl.bindTexture(this.gl.TEXTURE_2D, null);
        ff.enable(LIGHTING);
        this.gl.disable(this.gl.BLEND);
        this.gl.enable(this.gl.DEPTH_TEST);
    }
}