import { TEXTURE_UNIT } from './vendor/ff/ff';

// Carga una imagen y la convierte en una textura de WebGL
export async function loadTexture(
    gl: WebGL2RenderingContext,
    url: string,
    repeat: boolean = false
): Promise<WebGLTexture> {

    //Creamos una imagen y establecemos su ruta
    const image = new Image();
    image.src = url;

    // Mostramos la direccion exacta de la imagen
    console.log('Ruta de la textura:', image.src);

    //Esperamos a que la imagen termine de decodificarse
    await image.decode();

    // Creamos un objeto de textura
    const texture = gl.createTexture();

    if (texture === null) {
        throw new Error('No se pudo crear la textura: ' + url);
    }

    // Guardamos la unidad de textura que estaba activa
    const previousUnit = gl.getParameter(gl.ACTIVE_TEXTURE);

    // Seleccionamos la unidad utilizada por FixedFunction
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNIT);

    // Guardamos la textura que estaba asociada a esta unidad
    const previousTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);

    // Asociamos nuestra nueva textura
    gl.bindTexture(gl.TEXTURE_2D, texture);

    // Guardamos la configuracion anterior de orientacion
    const previousFlip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);

    // Invertimos verticalmente la imagen al cargarla
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    // Enviamos los pixeles de la imagen a la GPU
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image );

    // Filtro utilizado cuando la textura se ve mas pequeña
    gl.texParameteri( gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

    // Filtro utilizado cuando la textura se ve mas grande
    gl.texParameteri( gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR );
    // Por defecto, la textura no se repite
    let wrapMode: number = gl.CLAMP_TO_EDGE;

    // Si queremos repetir la textura, cambiamos el modo de envoltura
    if (repeat) {
        wrapMode = gl.REPEAT;
    }

    // Configuramos la envoltura en la direccion U
    gl.texParameteri( gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapMode);

    // Configuramos la envoltura en la direccion V
    gl.texParameteri( gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapMode);

    // Restauramos la configuracion anterior de WebGL
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, previousFlip);
    gl.bindTexture(gl.TEXTURE_2D, previousTexture);
    gl.activeTexture(previousUnit);

    // Retornamos la textura preparada para utilizarla
    return texture;

}