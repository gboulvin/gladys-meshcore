# MeshCore

Red mallada LoRa MeshCore: nodos, mensajes, batería y calidad de señal

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **MeshCore** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Necesita una **radio compañera** MeshCore con el firmware WiFi, accesible en su red local. Abra la pestaña **Configuración** e indique:

- **Dirección de la radio**: su dirección IP o nombre de host;
- **Puerto TCP**: 5000 por defecto;
- **Intervalo de actualización**: frecuencia de lectura de la batería y los nodos (mínimo 60 s).

Use **Probar la conexión** para comprobar el enlace. Todo queda en su red local, nada pasa por la nube.

## Uso

Una vez conectada, aparece un dispositivo **MeshCore** en la pestaña Descubrimiento. Expone el nivel y la tensión de la batería, el número de nodos conocidos, la relación señal/ruido (SNR) del último mensaje y su texto. Añádalo a sus paneles y escenas.

## Escenas y paneles

**Disparadores**: _Mensaje recibido_ (filtro por radio o remitente; variables `sender`, `text`, `snr`), _Batería de la radio baja_ (por debajo del 20 %, variable `level`) y _Nuevo nodo descubierto_ (variables `node`, `node_type`).

**Acciones**: _Enviar un mensaje mesh_ (a un nodo por su nombre; salidas `sent`, `recipient`) y _Actualizar la radio_ (salidas `refreshed`, `nodes`).

**Widget**: _Estado de MeshCore_ muestra la batería, los nodos conocidos, el estado del enlace, el último mensaje y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-meshcore/issues).
