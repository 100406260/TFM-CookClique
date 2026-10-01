# 📜 Registro de Cambios - CookClique (TFM)

Historial cronológico de cambios, modificaciones y mejoras realizadas en el backend, frontend y base de datos del proyecto.

---

## [2026-08-21 14:22] - Inicialización del Registro de Cambios
* **Archivo:** `CHANGELOG.md`
* **Tipo:** Creación
* **Descripción:** Se inicializa el archivo de seguimiento de cambios para auditar todas las modificaciones del proyecto.

---

## [2026-08-21 14:23] - Backend: Creación de Schemas para Creación de Recetas y Perfiles
* **Archivos modificados:**
  - `backend/app/schemas/recipe.py` (Líneas 6-35)
  - `backend/app/schemas/user.py` (Líneas 15-38)
  - `backend/app/schemas/ingredient.py` (Línea 17)
  - `backend/app/schemas/tag.py` (Línea 11)
  - `backend/app/schemas/__init__.py` (Líneas 1-3)
* **Tipo:** Modificación
* **Descripción:** 
  - Se añade `RecipeCreateIn` para permitir la recepción de `title`, `description`, `instructions`, `image_url`, `is_public` y lista de `tags`.
  - Se añade `UserProfileOut` y `UserUpdateIn` para el perfil de usuario con estadísticas (`recipes_count`, `followers_count`, `following_count`, `is_following`).
  - Se migra la sintaxis obsoleta `orm_mode = True` a `from_attributes = True` para compatibilidad completa con Pydantic v2.

---

## [2026-08-21 14:24] - Backend: Endpoints de Creación de Recetas, Recetas de Usuario y Corrección de Tags
* **Archivo modificado:** `backend/app/api/recipes.py` (Líneas 1-255)
* **Tipo:** Modificación / Corrección de Bug
* **Descripción:**
  - Se implementa `POST /recipes/` protegido con `get_current_user` para insertar la receta y sus etiquetas (`recipe_tags`) asociadas al usuario autenticado.
  - Se corrige el bug en la consulta de tags de `GET /{recipe_id}/detail`: se sustituye la condición errónea `Tag.tag_id == Tag.id` por `Tag.recipe_id == recipe.id` y `Tag.tag_name`, devolviendo los tags reales de la receta.
  - Se implementa `GET /recipes/user/{user_id}` para listar todas las recetas creadas por un usuario con carga por lote de ingredientes, tags, likes y comentarios.
  - Se optimiza la carga de tags por lote en la búsqueda local de recetas (`GET /recipes/search`).

---

## [2026-08-21 14:24] - Backend: Endpoints de Perfil y Sistema Follow
* **Archivo modificado:** `backend/app/api/users.py` (Líneas 1-135)
* **Tipo:** Modificación / Nueva funcionalidad
* **Descripción:**
  - Se añade `GET /users/{user_id}` para devolver el perfil con contadores en tiempo real de recetas publicadas, seguidores y seguidos.
  - Se añade `PUT /users/me` para que el usuario autenticado pueda editar su biografía y foto de perfil.
  - Se añade `POST /users/{user_id}/follow` para seguir o dejar de seguir (toggle) a otros usuarios de forma atómica.

---

## [2026-08-21 14:25] - Backend: Integración con API de Edamam
* **Archivos creados/modificados:**
  - `backend/app/api/edamam.py` (Creación)
  - `backend/app/api/__init__.py` (Exportación de `edamam_router`)
  - `backend/app/main.py` (Montaje de `app.include_router(edamam_router)`)
* **Tipo:** Creación
* **Descripción:** 
  - Se implementa el endpoint `GET /edamam/search` que conecta con la API externa de recetas de Edamam de forma segura en el servidor.

---

## [2026-08-21 14:26] - Frontend: Actualización de Tipos TypeScript y Métodos de API
* **Archivos modificados:**
  - `frontend/src/types.ts`
  - `frontend/src/api.ts`
* **Tipo:** Modificación
* **Descripción:**
  - En `types.ts` se agregan las interfaces `UserProfile`, `Tag`, `EdamamRecipe` y se actualiza `RecipeDetail` para aceptar etiquetas `Tag[] | string[]`.
  - En `api.ts` se implementan los métodos `fetchFeed`, `fetchUserProfile`, `fetchUserRecipes`, `updateProfile`, `toggleFollow`, `searchEdamam`, `createIngredient` y `createRecipe`.

---

## [2026-08-21 14:27] - Frontend: Conexión de Feed Dinámico al Usuario Autenticado
* **Archivo modificado:** `frontend/src/pages/FeedPage.tsx`
* **Tipo:** Modificación / Corrección
* **Descripción:**
  - Se elimina el UUID de prueba hardcodeado (`11111111-1111-...`) y se conecta a `useAuth()` (`user.id`) mediante `fetchFeed`.
  - Se implementan esqueletos de carga (skeletons) y una vista amigable de feed vacío con accesos directos para explorar recetas o publicar la primera.
  - Se añaden enlaces al perfil del autor (`/user/:id`) y a la vista de detalle de la receta.

---

## [2026-08-21 14:28] - Frontend: Unificación de Rutas y Navegación
* **Archivos modificados:**
  - `frontend/src/main.tsx`
  - `frontend/src/components/NavBar.tsx`
* **Tipo:** Modificación / Corrección
* **Descripción:**
  - Se unifican los enlaces de "Crear receta" a `/recipes/new` tanto en la barra de navegación de escritorio como en la vista móvil.
  - Se añaden rutas espejo (`/feed`, `/recipe/:id`, `/recipes/:id`, `/recipes/new`, `/recipe/new`, `/profile`, `/user/:id`) en `createBrowserRouter`.

---

## [2026-08-21 14:29] - Frontend: Implementación Completa de la Página de Perfil
* **Archivo modificado:** `frontend/src/pages/ProfilePage.tsx`
* **Tipo:** Modificación / Nueva funcionalidad
* **Descripción:**
  - Se sustituye el placeholder estático por una vista completa que carga la información del usuario logueado o del usuario consultado por URL (`/profile` o `/user/:id`).
  - Se muestra la tarjeta de perfil con avatar, biografía, contadores (recetas, seguidores, seguidos).
  - Se implementa el botón interactivo de Seguir/Siguiendo y el formulario desplegable para editar la foto y biografía en el perfil propio.
  - Se renderiza la cuadrícula de recetas creadas por el usuario.

---

## [2026-08-21 14:30] - Frontend: Visualización de Tags y Conexión de Edamam
* **Archivos modificados:**
  - `frontend/src/pages/RecipeDetailPage.tsx`
  - `frontend/src/pages/SearchEdamamPage.tsx`
  - `frontend/src/components/CommentList.tsx`
* **Tipo:** Modificación / Corrección
* **Descripción:**
  - En `RecipeDetailPage.tsx` se renderizan las etiquetas (tags) con estilo badge `#tag` y enlace al perfil del autor.
  - En `SearchEdamamPage.tsx` se conecta con `api.searchEdamam()` centralizado.
  - En `CommentList.tsx` se corrige la firma de `createComment` y se sustituye `c.comment_id` por `c.id`.

---

## [2026-08-21 15:30] - Base de Datos: Creación de la Tabla `recipe_saves` en Supabase
* **Archivos creados/modificados:**
  - `backend/app/models/save.py` (Creación)
  - `backend/app/models/__init__.py` (Exportación de `RecipeSave`)
* **Tipo:** Creación / BD
* **Descripción:** Se define el modelo SQLAlchemy `RecipeSave` mapeando a la tabla `recipe_saves` con clave primaria compuesta `(user_id, recipe_id)` y fecha de guardado, sincronizándola en la base de datos de Supabase PostgreSQL.

---

## [2026-08-21 15:31] - Backend: Módulo de Upload de Imágenes y Servidor de Archivos Estáticos
* **Archivos creados/modificados:**
  - `backend/app/api/upload.py` (Creación)
  - `backend/app/main.py` (Montaje de `StaticFiles` en `/static/uploads` y router de upload)
  - `backend/app/api/__init__.py` (Exportación de `upload_router`)
* **Tipo:** Creación / Feature
* **Descripción:** Se implementa el endpoint `POST /upload/image` para aceptar fotos desde el ordenador del usuario, almacenándolas en el directorio `backend/uploads/` con nombres únicos UUID y sirviéndolas de manera segura mediante FastAPI `StaticFiles`.

---

## [2026-08-21 15:32] - Backend: Endpoints de Edición de Recetas, Guardados y Listas de Seguidores
* **Archivos modificados:**
  - `backend/app/schemas/recipe.py` (Adición de `RecipeUpdateIn` e `IngredientInput`)
  - `backend/app/schemas/recipe_detail.py` (Adición de `is_saved_by_me` e `instructions`)
  - `backend/app/schemas/feed.py` (Adición de `is_saved_by_me`)
  - `backend/app/api/recipes.py` (Implementación de `PUT /recipes/{id}`, `DELETE /recipes/{id}`, `POST /recipes/{id}/save`, `GET /recipes/saved` y carga en lote de `is_saved_by_me`)
  - `backend/app/api/users.py` (Implementación de `GET /users/{id}/followers` y `GET /users/{id}/following`)
  - `backend/app/api/feed.py` (Adición de subconsulta `saved_exists` para reflejar el estado de guardado en el feed)
* **Tipo:** Modificación / Feature
* **Descripción:** 
  - Se permite la edición y eliminación de recetas creadas por el propio usuario, actualizando atómicamente sus tags e ingredientes.
  - Se agrega la funcionalidad de guardar/desguardar recetas en favoritos (bookmarks) y consultar la lista personal de recetas guardadas.
  - Se añaden endpoints para consultar los usuarios seguidores y seguidos con su estado de follow.

---

## [2026-08-21 15:33] - Frontend: Ingredientes en una Sola Línea, Adición al Principio y Subida Local
* **Archivos modificados:**
  - `frontend/src/types.ts`
  - `frontend/src/api.ts`
  - `frontend/src/pages/CreateRecipePage.tsx`
* **Tipo:** Modificación / UI & Feature
* **Descripción:**
  - Se rediseñó el formulario de ingredientes para que Nombre, Cantidad, Unidad y botón Eliminar queden en una **misma línea horizontal**.
  - Al pulsar `+ Añadir ingrediente al principio`, la nueva fila se inserta en la parte superior del listado (`[nuevo, ...prev]`).
  - Se añadió selector de archivos `<input type="file" />` para subir imágenes directamente desde el ordenador con previsualización inmediata.

---

## [2026-08-21 15:34] - Frontend: Página de Edición de Recetas y Registro de Rutas
* **Archivos creados/modificados:**
  - `frontend/src/pages/EditRecipePage.tsx` (Creación)
  - `frontend/src/main.tsx` (Rutas `/recipe/:id/edit` y `/recipes/:id/edit`)
  - `frontend/src/pages/RecipeDetailPage.tsx` (Botón "✏️ Editar receta", botón "📑 Guardar receta" / "🔖 Guardada" e instrucciones)
* **Tipo:** Creación / UI
* **Descripción:**
  - Se implementó la vista completa `EditRecipePage.tsx` para cargar los datos existentes de una receta, modificar fotos, instrucciones, tags e ingredientes en línea y guardar o eliminar la receta.
  - En `RecipeDetailPage.tsx` se añadió el botón de acceso directo a editar para el autor y el botón interactivo para guardar recetas en favoritos.

---

## [2026-08-21 15:35] - Frontend: Modales de Seguidores/Siguiendo y Pestaña de Recetas Guardadas en Perfil
* **Archivo modificado:** `frontend/src/pages/ProfilePage.tsx`
* **Tipo:** Modificación / UI & Feature
* **Descripción:**
  - Se implementaron pestañas en el perfil: **"Mis Recetas"** y **"🔖 Guardadas"**.
  - Al hacer clic en los contadores de **"Seguidores"** o **"Siguiendo"**, se abre un modal interactivo con la lista de usuarios, sus fotos, biografías y botón para seguir/dejar de seguir.
  - Se añadió soporte para subir foto de perfil local desde el disco duro.

---

## [2026-09-02 12:46] - Backend y Frontend: Integración Abierta y Gratuita con TheMealDB
* **Archivos creados/modificados:**
  - `backend/app/api/themealdb.py` (Creación)
  - `backend/app/api/edamam.py` (Adaptación a TheMealDB)
  - `backend/app/api/__init__.py` (Exportación de `themealdb_router`)
  - `backend/app/main.py` (Montaje de `themealdb_router`)
  - `frontend/src/types.ts` (Adición de `TheMealDBRecipe` y `TheMealDBIngredient`)
  - `frontend/src/api.ts` (Implementación de `searchTheMealDB` y `fetchRandomMeal`)
  - `frontend/src/pages/SearchEdamamPage.tsx` (Revamp completo a explorador TheMealDB)
  - `frontend/src/components/NavBar.tsx` (Actualización de enlaces a TheMealDB)
  - `frontend/src/main.tsx` (Ruta `/search/themealdb`)
* **Tipo:** Creación / Reemplazo de API Externa
* **Descripción:**
  - Se sustituye Edamam por **TheMealDB**, una API abierta y gratuita sin claves de pago.
  - Endpoints `/themealdb/search` y `/themealdb/random` con parseo de ingredientes, medidas, instrucciones y vídeos de YouTube.

---

## [2026-09-02 13:30] - Backend y Frontend: Desplegables de Filtros y Traducción Español en Buscadores
* **Archivos modificados:**
  - `backend/app/api/recipes.py` (Líneas 406-456: soporte del parámetro `filter_by` en `GET /recipes/search` para filtrar por `all`, `title`, `ingredient`, `tag` o `author`)
  - `backend/app/api/themealdb.py` (Líneas 1-175: implementación de diccionario y motor de traducción culinaria Español ➔ Inglés, soporte de `filter_by` para `meal`, `ingredient`, `category`, `area` y endpoint `GET /themealdb/lookup/{meal_id}`)
  - `frontend/src/api.ts` (Líneas 92-98 y 240-255: actualización de firmas de `searchLocalRecipes`, `searchTheMealDB` y adición de `lookupTheMealDB`)
  - `frontend/src/pages/SearchLocalPage.tsx` (Líneas 1-128: inclusión del desplegable de filtro por Todo, Nombre, Ingrediente, Tag o Cocinero)
  - `frontend/src/pages/SearchEdamamPage.tsx` (Líneas 1-260: inclusión del desplegable de filtros por Plato, Ingrediente, Categoría o País, indicador de traducción automática y carga dinámica de detalles)
* **Tipo:** Modificación / Feature & UX
* **Descripción:**
  - **Buscador Propio (CookClique):** Se implementó un selector desplegable para que el usuario pueda buscar específicamente por nombre de la receta, ingredientes, etiquetas (`tags`), cocinero/usuario o en todo a la vez.
  - **Buscador TheMealDB:** Se implementó un desplegable para buscar por plato en general, por ingrediente principal, por categoría o por país/cocina de origen.
  - **Traducción Automática Español ➔ Inglés:** Se integró un motor de traducción culinaria para que al buscar términos en español TheMealDB reciba el término en inglés.

---

## [2026-09-04 10:57] - Documentación Técnica: Generación de PDF Extensivo y Detallado para Memoria TFM
* **Archivo modificado:** `Estructura_de_Datos_CookClique.pdf`
* **Tipo:** Documentación Exhaustiva / Memoria TFM
* **Descripción:**
  - Se expandió y regeneró el documento PDF oficial con el desglose técnico detallado del modelo de datos de CookClique para su inclusión en la memoria del TFM.

---

## [2026-09-04 11:23] - Backend y Frontend: Unificación Visual de Recetas, Eliminación de Emoticonos y Traducción Completa
* **Archivos modificados:**
  - `backend/app/api/themealdb.py` (Líneas 1-280: traducción integral de títulos, categorías, orígenes, ingredientes, medidas e instrucciones completas al español, con optimización de traducción por lote y caché)
  - `frontend/src/types.ts` (Líneas 90-112: extensión de `TheMealDBRecipe` con `title` y `description` opcionales)
  - `frontend/src/pages/SearchLocalPage.tsx` (Líneas 1-135: eliminación de todos los emoticonos de los títulos, menús desplegables y opciones de búsqueda; unificación del diseño de tarjetas)
  - `frontend/src/pages/SearchEdamamPage.tsx` (Líneas 1-380: unificación completa del diseño visual de recetas internacionales con el estilo exacto de `RecipeDetailPage.tsx`; eliminación de emoticonos en menús y botones; visualización de ingredientes con medidas e instrucciones paso a paso en español)
* **Tipo:** Modificación / UI, UX & Internacionalización
* **Descripción:**
  - **Unificación Visual:** Las recetas de TheMealDB ahora se presentan exactamente con la misma estética, estructura de tarjetas, tipografía, badges, bloques de ingredientes e instrucciones de preparación que las recetas de los usuarios de CookClique.
  - **Limpieza de Emoticonos:** Se eliminaron todos los emoticonos de las pestañas de búsqueda, selectores desplegables, botones y etiquetas para brindar una interfaz sobria y profesional.
  - **Traducción Completa al Español:** Se tradujeron todos los elementos de TheMealDB: nombres de platos, categorías gastronómicas, países de origen, lista de ingredientes con sus cantidades/unidades y las instrucciones paso a paso de preparación.

---

## [2026-09-04 12:20] - Frontend: Limpieza Global de Emoticonos Innecesarios y Preservación Exclusiva de Iconos de Interacción
* **Archivos modificados:**
  - `frontend/src/pages/CreateRecipePage.tsx` (Líneas 126 y 182: eliminación de emoticonos decorativos de cocinero y carpeta de archivo)
  - `frontend/src/pages/EditRecipePage.tsx` (Líneas 204 y 258: eliminación de emoticonos de papelera y carpeta de archivo)
  - `frontend/src/pages/ProfilePage.tsx` (Líneas 245, 275, 432, 476, 502: eliminación de emoticonos de lápiz, carpeta, platos de sopa y notas; conservación de iconos de like `❤️`, comentario `💬` y guardado `🔖`)
  - `frontend/src/pages/RecipeDetailPage.tsx` (Líneas 208, 236, 271, 303, 328: eliminación de emoticonos de lápiz, candado, sartén, estrellas decorativas; conservación estricta de iconos de like `❤️`/`🤍`, comentario `💬` y guardado `🔖`)
  - `frontend/src/pages/SearchEdamamPage.tsx` (Líneas 24, 41, 46, 66, 160-168, 386: sustitución de estrellas y flechas decorativas por viñetas limpias; limpieza de estados auxiliares)
  - `frontend/src/components/RecipeCard.tsx` (Líneas 62 y 75: eliminación de emoticonos decorativos de ojos y siluetas de usuario, conservando los contadores de like `❤️` y comentarios `💬`)
* **Tipo:** Modificación / UI & Limpieza Visual
* **Descripción:**
  - Se eliminaron todos los emoticonos decorativos e innecesarios a lo largo de todas las vistas del frontend (perfil, creación, edición, detalles, búsqueda local, búsqueda TheMealDB y feed).
  - Se mantuvieron única y exclusivamente los iconos funcionales de interacción de la plataforma: **Like** (`❤️` / `🤍`), **Comentarios** (`💬`) y **Guardado/Favoritos** (`🔖`).
  - Sustitución de placeholders informales por textos sobrios ("Sin foto", "Privada", "Editar perfil", "Eliminar receta").
  - Verificación del empaquetado del frontend mediante `npm run build` con 0 errores TypeScript/Vite.
