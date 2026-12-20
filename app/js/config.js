// URL de la app web de Apps Script (Implementar > Administrar implementaciones > URL).
const URL_APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbzhalT4wWnTtSgGdcluBOqAfsMw-AjBtyemgf9EC7QPdjzwDru_BvLBI5kLxijS16MeUw/exec';

const enLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

// En la compu se usa el servidor de prueba (dev/servidor.js).
export const API_URL = enLocal ? '/api' : URL_APPS_SCRIPT;
export const VERSION = '0.11.0';

// Clave de Google Maps (proyecto «Brasil 2027» en Google Cloud). Está limitada a la página de la app
// y a localhost:8080, y solo sirve para mapas: por eso puede estar a la vista.
export const CLAVE_GOOGLE_MAPS = 'AIzaSyCLtV08cQ1siGLsSfT5_sHL70UCnTCqXDQ';
