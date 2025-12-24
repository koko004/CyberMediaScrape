# CyberMediaScrape

CyberMediaScrape es una potente aplicación web creada con Next.js y Firebase Studio que te permite extraer y descargar medios (imágenes) de Reddit de forma sencilla. Introduce el nombre de un subreddit o de un usuario y la aplicación buscará y mostrará las imágenes para que puedas verlas y descargarlas.

## Características

-   **Raspado de medios:** Extrae imágenes de cualquier subreddit o perfil de usuario de Reddit.
-   **Visualización en tiempo real:** Las imágenes descargadas aparecen en una galería en tiempo real a medida que se obtienen.
-   **Opciones de descarga:** Descarga imágenes de forma individual, todas a la vez o como un archivo ZIP.
-   **Panel de configuración:** Configura fácilmente tus credenciales de la API de Reddit y las opciones de la aplicación.
-   **Diseño moderno:** Una interfaz de usuario elegante y receptiva creada con ShadCN UI y Tailwind CSS.

## Capturas de pantalla

Aquí tienes un vistazo de cómo es la aplicación:

### Panel principal
<img src="https://github.com/user-attachments/assets/9129e0bc-4f26-41a5-8d95-b6cc0135b1c0" />

*El panel principal donde introduces el objetivo y ves las imágenes extraídas.*

### Página de configuración
<img width="1366" height="829" alt="image" src="https://github.com/user-attachments/assets/1cd858b7-e62f-46e7-8337-a94d2fff1327" />

*La página de configuración para gestionar las credenciales de la API y los ajustes de la aplicación.*

## Instalación:

Local:
```
git clone https://github.com/koko004/CyberMediaScrape
cd CyberMediaScrape
npm run dev
```
Docker:
```
git clone CyberMediaScrape
cd CyberMediaScrape
docker-compose up -d --build
```

## Primeros pasos

1.  Ve a la página de **Configuración** e introduce tus credenciales de la API de Reddit.
2.  Vuelve a la página principal.
3.  Introduce un subreddit o un nombre de usuario en el campo de entrada (por ejemplo, "cyberpunk").
4.  Haz clic en **"Iniciar raspado"** para comenzar el proceso.
5.  Observa cómo las imágenes aparecen en la galería de abajo.
6.  Utiliza los botones de descarga para guardar las imágenes que desees.
