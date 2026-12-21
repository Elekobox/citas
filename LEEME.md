# Citas peluquería · Elekobox

App de reservas para peluquerías. Cada peluquería tiene su hoja de Google (agenda, precios, horario) y su enlace:

    https://elekobox.github.io/citas/?p=NOMBRE        ← para clientes (WhatsApp, Instagram, QR)
    https://elekobox.github.io/citas/?p=NOMBRE#panel  ← panel de la peluquería (pide PIN)

Sin `?p=` la página funciona como demo con datos inventados guardados en el navegador.

## Alta de una peluquería nueva (10 minutos)

1. En la cuenta de Google de Elekobox, crea una hoja de cálculo nueva llamada "Citas – NOMBRE".
2. Extensiones > Apps Script. Borra lo que haya y pega `google/Code.gs`. Guarda.
3. Elige la función `setup` y pulsa Ejecutar. Acepta los permisos (pantalla "Google no ha verificado esta aplicación" > Configuración avanzada > Ir a…). En el registro aparece el PIN del panel.
4. Implementar > Nueva implementación > tipo Aplicación web. Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario. Copia la URL que acaba en /exec.
5. En la hoja, pestañas Ajustes, Profesionales y Servicios: pon los datos reales (nombre, WhatsApp con 34 delante, horario, días cerrado, PIN si quieres otro).
6. Añade la peluquería a `salones.json` y súbelo:

       { "nombre": { "api": "https://script.google.com/macros/s/.../exec" } }

7. Prueba una reserva desde el móvil y mírala en la pestaña Citas de la hoja y en el panel.

Si cambias `Code.gs` más adelante: Implementar > Gestionar implementaciones > editar > Versión nueva (así la URL no cambia).

## Qué guarda

Pestaña Citas: id, fecha de creación, día, hora, profesional, servicio, precio, minutos, nombre, teléfono, estado (ok / done / cancel) y origen (app / panel).
Los clientes solo ven qué horas están ocupadas, nunca nombres ni teléfonos. El panel y los cambios de estado piden el PIN.
