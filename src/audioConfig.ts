import fireNationThemeUrl from './assets/FireNationTheme.mp3';
import fireSoundUrl from './assets/fire2.mp3';
import targetHitSoundUrl from './assets/targetHit.mp3';
import fallSoundUrl from './assets/fall2.mp3';

export const audioConfig = {
    // música de fondo
    music: true,      
    // disparar proyectil 
    fire: true,      
    // chocar con objetivo  
    hit: true, 
    // caer fuera de límites        
    fall: true,        
    musicUrl: fireNationThemeUrl,
    // Poenmos la musica baja para no distraer
    musicVolume: 0.4, 
    sfxVolume: 0.25,
};

// Variable para almacenar la instancia de música de fondo
let bgm: HTMLAudioElement | null = null;

// Función auxiliar para reproducir un efecto de sonido
function playSfx(url: string): void {
    const clip = new Audio(url);
    clip.volume = Math.max(0, Math.min(1, audioConfig.sfxVolume));
    void clip.play().catch(() => {});
}

// Función para desbloquear la música de fondo y reproducirla si está habilitada
export function unlockAudio(): void {
    if (audioConfig.music) {
        startMusic();
    } else {
        stopMusic();
    }
}

// Función para iniciar la música de fondo si está habilitada
export function startMusic(): void {

    // Si la música está deshabilitada, detenemos cualquier reproducción y salimos
    if (!audioConfig.music) {
        stopMusic();
        return;
    }

    // Si la música de fondo aún no se ha creado, la creamos y configuramos para que se repita
    if (!bgm) {
        bgm = new Audio(fireNationThemeUrl);
        bgm.loop = true;
    }

    // Ajustamos el volumen de la música de fondo según la configuración y reproducimos la música
    bgm.volume = Math.max(0, Math.min(1, audioConfig.musicVolume));
    void bgm.play().catch(() => {});
}

// Función para detener la música de fondo si está reproduciéndose
export function stopMusic(): void {
    if (bgm) {
        bgm.pause();
    }
}

// musica de lanzamiento de proyectil
export function playFireSound(): void {
    if (!audioConfig.fire) return;
    playSfx(fireSoundUrl);
}

// musica de impacto con objetivo
export function playTargetHitSound(): void {
    if (!audioConfig.hit) return;
    playSfx(targetHitSoundUrl);
}

// musica de caida fuera de limites
export function playFallSound(): void {
    if (!audioConfig.fall) return;
    playSfx(fallSoundUrl);
}