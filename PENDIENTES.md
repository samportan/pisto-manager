# Lo que sigue en Pisto

**1. Esta semana, en el teléfono**
- [ ] Quitar las ventas de prueba, si se guardó alguna
- [ ] Probar el escáner con la cámara
- [ ] Usar la app un día normal y anotar lo que estorbe o no se entienda

**2. Cuidar el dinero y los datos**
- [ ] Guardar el costo por unidad con más decimales (un huevo de $0.158 cuenta como $0.16 en la ganancia). Preparado y probado en la rama; falta permiso para aplicarlo en producción
- [ ] Revisar que el código que ya existía cumpla las reglas nuevas
- [x] Agregar pruebas automáticas de deudas, caja y ganancia (`lib/business-money.test.mjs`)
- [x] Revisar que cada tienda vea solo lo suyo (`lib/store-separation.test.mjs`)
- [ ] Aplicar `same_store_references`: impide usar en una venta o compra un cliente, proveedor o producto de otra tienda. Falta aplicarla en la base de prueba y, con permiso, en producción
- [ ] Al borrar una venta anterior al último conteo de caja, la caja no baja
- [ ] Decidir si el envío de una compra debe restarse de la ganancia (hoy solo sale de la caja)
- [ ] En productos por peso, la caja y las ventas difieren en fracciones de centavo
- [ ] Confirmar que haya copias de seguridad de los datos

**3. Limpieza**
- [ ] Corregir los errores de estilo de código que marca el revisor
- [ ] Decidir si se quitan las pantallas viejas de finanzas personales (cuentas, presupuestos y movimientos)

**4. Ideas para después**
- [ ] Vender sin señal y que se guarde solo al volver la conexión
- [ ] Mandar por WhatsApp el recordatorio de lo que deben
- [ ] Mostrar un cierre del día: cuánto se vendió y cuánto debe haber en caja
