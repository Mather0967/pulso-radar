# Costanera Autos · demo de gestión para automotoras

Sistema de ejemplo para mostrar en una visita a una automotora: patio visto desde arriba, stock, consultas, bandeja, pruebas de manejo, tasaciones, taller, financiación, números del mes, automatizaciones y recorridos. Todo usa datos de ejemplo; ninguna integración está conectada.

| Necesito | Cómo |
|---|---|
| Desarrollar | `npm install` → `npm run dev` |
| Probar | `npm test` |
| Publicar en el Studio | `npm run publish:studio` (compila con `--mode portal` y copia a `../studio/public/automotora/`) |

Los datos viven en el navegador (localStorage, clave `rivect-costanera-v1`). "Restaurar escenario inicial" está en Recorridos y en Ajustes.
