# Reunión de descubrimiento con la contadora

## Objetivo

Registrar el proceso manual real, sin asumir cómo funciona. No pedir ni copiar contraseñas fiscales en este documento.

## Antes de empezar

- Pedir que muestre un caso de prueba o un caso autorizado y que oculte datos sensibles.
- Confirmar qué autorización permite operar el servicio y si existe delegación formal.
- Aclarar que no se grabarán secretos ni se guardarán claves en el repositorio.
- Registrar nombres exactos de botones/opciones, pero sanitizar CUIT, importes y datos personales.

## Ya confirmado (no preguntar de nuevo)

- **Pago Link = pagar con Red Link** (D-004, 2026-12-18). En la reunión solo anotar cómo aparece escrito en pantalla si hace falta para selectores/evidencia; no reabrir el significado.

## Recorrido a observar

1. ¿Desde qué servicio/pantalla comienza?
2. ¿Cómo selecciona el contribuyente? Ingresa a su portal a traves de CUIT y CLAVE FISCAL
3. ¿Cómo accede a CCMA? ¿Con qué mecanismo autorizado? Ingresa a traves del portal del cliente logueado buscando CCMA en Mis Servicios
4. ¿Qué consulta primero y qué período revisa? CALCULO DE DEUDA sin modificar periodos DESDE y HASTA, pero la fecha de CALCULO siempre esta estandarizada en el dia que estas consultando, en este caso mostraria 18/12/2026
5. ¿Cómo determina si hay deuda/obligaciones? Una vez calculado, sale un reporte de todo lo que adeuda, pero lo que necesita es que en el boton de VOLANTE de Pago, nos lleva a otro reporte/summary con las deudas de los diferentes impuestos a pagar del monotributo, al seleccionar uno de ellos, se autoseleccionan los otros correspondientes por ejemplo 020, 021 y 024 como impuestos, al seleccionar uno de ellos se seleccionan los 3 o más de acuerdo al cliente, ya que algunos deben pagar ingresos brutos, pero el flujo es el mismo, si seleccionas 1 item del periodo a generar, se autoseleccionan todos los items que deben ir en el VEP, luego abajo de todo ese summary, aparece un boton que dice Generar VEP o QR como un unico botón
6. ¿Qué hace si no hay obligaciones? Cuando ingresamos a Volante de Pago no aparecen conceptos a pagar porque el cliente no tiene deuda, sino que aparece un boton Pago de obligacion actual, pero como estariamos generando los VEPS el primer dia del mes, siempre habria deuda para todos porque todos estan obligados a pagar sus monotributos y conceptos correspondientes
7. ¿Qué conceptos, períodos y vencimientos considera? Solo queremos por el momento  contemplar los periodos del mes corriente, osea que cuando la contadora quiera traer los veps/qr de los clientes, sea sobre el mes que se consulta, siendo que el VEP o QR se habilita desde el primer dia del mes (01 del mes corriente sin importar el dia que caiga) 
8. ¿En qué momento decide generar QR o VEP? Lo hace una vez que selecciona los conceptos a pagar en el reporte del cliente y hace click en el botón unico de generar QR o VEP y de ahi nos lleva a otra pagina que nos da los medios de pago, una vez selecionado PAGO QR, sale un PopUp informando Medio de pago  
¿Queres enviar el VEP a ARCA-QR? y botones Cancelar y Aceptar. Al presionar Aceptar se genera un QR sobre otra pagina y te informa Enviaste el VEP a la enteidad de pago, con detalles como  
N° de VEP:  
Descripcion  
CUIT  
Importe  
y el QR con botones debajo de Ver Detalle y Descargar VEP  
(actualmente una vez generado el QR, la contadora hace captura del QR, copia el importe y se lo pasa por whatsapp)
9. ¿Qué opciones exactas aparecen para QR? Solo una que es mandar a ARCA QR para generar el mismo, luego ese el cliente pagara con la APP que prefiera
10. ¿Qué opciones exactas aparecen para VEP? (incluye Red Link / Pago Link ya confirmado)  
PAGAR como Red Link como medio de pago y un popUp  
¿Querés enviar el VEP a RED LINK?  
¿Querés enviar el VEP a BANELCO?   

11. ¿Qué confirma que el QR/VEP se generó correctamente? Dirige a una pantalla donde muestra  
Enviaste el VEP a la entidad de pago.

    N° de VEP : 17*******59

    Descripción: Monotributo - Pago Mensual - Personas Fisicas (sin CUR)

    CUIT: 23-3*****7-9

    Importe: $ XXX7,51
12. ¿Dónde obtiene o descarga el comprobante/instrumento? Desde la misma pagina que se dirige en la respuesta de la pregunta 11
13. ¿Qué errores o casos especiales aparecen? Cuando el servicio esta roto aparece un error generico como un 404
14. ¿Qué hace si el portal tarda, se desconecta o no confirma? Generalmente si esta andando el servicio, la tardanza en generar es instantanea
15. ¿Cómo registra hoy que un cliente quedó procesado? El mes siguiente cuando ingresa nuevamente al reporte del cliente chequea si pago el mes que deberia haber pagado
16. ¿El primer día hábil procesa a todos o solo a quienes tienen obligaciones? Procesas a todos los que tiene en su listado de EXCEL como clientes
17. ¿La generación debe requerir aprobación humana? No requiere autorizacion ya que se hace desde adentro del portal de CCMA de cada cliente logueado
18. ¿Qué clientes deben excluirse o pausarse? En principio debe generar a todos los de la lista si importar si vienen o no pagando sus deudas
19. ¿Qué volumen aproximado procesa por mes y cuánto tarda?  64 clientes y le lleva aproximadamente y le lleva casi todo el dia haciendo un ida y vuelta con su hermana  
  
Notas:   
N1: La sesión si esta inactiva expira y hay que hacer todo desde 0  
N2: La contadora tiene un excel donde contiene todas los CUIT y CLAVES FISCALES de sus clientes  
N3: En el excel tambien tiene una casilla donde indica como paga cada cliente, esto se podria agregar como medio de pago favorito, pero que sea editable en caso de querer enviarlo  
N4: Buscar una forma que una vez que se generen los QR o VEP, se envien automaticamente a los clientes a traves de Whatsapp, a traves de nros de celular que tambien podemos proporcionar en el excel, si fuera que importamos un excel personal cada vez que la contadora u otro que use el sistema importe el excel con estos datos y desde ese momento parta el sistema para realizar el flujo con esos datos.

## Tabla para documentar cada paso

| Nº  | Pantalla/servicio                                                                          | Acción                                                                                                                                                                                         | Dato de entrada                                                                                                  | Decisión/regla                                                                                                                                                                                                      | Resultado esperado                                                                                           | Error/alternativa                                                     |
| --- | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| 0   | [https://www.arca.gob.ar/landing/](https://www.arca.gob.ar/landing/)                       | Iniciar Sesion en Ingresar con Clave Fiscal                                                                                                                                                    | Selector btn: Role: Link Name: "Iniciar sesion"                                                                  | Tocar el boton Iniciar sesión de la primera pantalla del flujo                                                                                                                                                      | Inicio de Sesion de cada cliente                                                                             | Vencimiento de clave 1 vez por año / se puede reemplazar por la misma |
| 1   | Ingresar CUIT                                                                              | Ingresa solo CUIT                                                                                                                                                                              | CUIT del cliente                                                                                                 | Insertar CUIL/CUIT en el input de la pantalla 2 del flujo                                                                                                                                                           | Pasar a la pantalla de ingresar Clave                                                                        | CUIT/CUIL incorrecto si no encuentra como CUIT/CUIL valido            |
| 2   | Ingresar CLAVE                                                                             | Ingresa clave alfanumerica, pide solo 1 caracter en mayus y 8 caracteres como minimo                                                                                                           | CLAVE del cliente                                                                                                | Insertar TU CLAVE en el input de la pantalla 2 del flujo                                                                                                                                                            | Ingresar correctamente al portal del cliente                                                                 |                                                                       |
| 3   | Ingresar CCMA en el buscador de Mis servicios                                              | Tipear CCMA                                                                                                                                                                                    | "CCMA - CUENTA CORRIENTE DE CONTRIBUYENTES MONOTRIBUTISTAS Y AUTONOMOS Selector. Role: combobox Name: "Buscador" |                                                                                                                                                                                                                     | Muetra el resultado exacto de la busqueda                                                                    |                                                                       |
| 4   | Ingresa al panel de CCMA haciendo click en el resultado exacto anterior                    | Ingresar al calculo de deuda del cliente logueado                                                                                                                                              | Role: button Name: "CALCULO DE DEUDA"                                                                            | Una vez que se realiza CALCULO DE DEUDA sin modificar PERIODO y dando por hecho que viene por defecto en FECHA DE CALCULO la fecha que hacemos la consulta                                                          | Muestra una lista con lo que ha pagado y no el cliente en el ultimo tiempo, mostrando saldo deudor y acredor |                                                                       |
| 5   | Seleccionar debajo del summary de deudas al Volante de PAGO                                | Ingresar por VOLANTE DE PAGO                                                                                                                                                                   | Role: button Name: "VOLANTE DE PAGO"                                                                             |                                                                                                                                                                                                                     | Muestra una lista de los conceptos a pagar con su periodo correspondiente y un check para seleccionarlos     |                                                                       |
| 6   | Seleccionar los check de los conceptos a pagar respecto al periodo de ese mes que queremos | Al seleccionar 1 check del periodo se autoseleccionan los que correspondan al mismo periodo                                                                                                    |                                                                                                                  |                                                                                                                                                                                                                     |                                                                                                              |                                                                       |
| 7   | Presionar GENERAR VEP O QR                                                                 | Generar el VEP O QR luego de haber seleccionado los items del periodo                                                                                                                          |                                                                                                                  |                                                                                                                                                                                                                     |                                                                                                              |                                                                       |
| 8   | Seleccionar el medio de pago                                                               |                                                                                                                                                                                                | QR o VEP (puede ser a traves de PAGAR o Pago Mis Cuentas)                                                        |                                                                                                                                                                                                                     |                                                                                                              |                                                                       |
| 9   | Pantalla de confirmacion                                                                   | Muestra una pantalla donde informa que se ha enviado el VEP a la entidad de pago. Si es QR muestra tambien el QR y si es por los otros medios solo muestra botones VER DETALLE y Descargar VEP |                                                                                                                  |                                                                                                                                                                                                                     |                                                                                                              |                                                                       |
| 10  | Envio al CLIENTE                                                                           | Envio de QR o VEP a traves de WSPP                                                                                                                                                             | Capturas e información de importes                                                                               | La contadora le envia el QR al cliente a traves de wspp junto a información como nombre del cliente, cuil, importe y en caso de ser VEP, descarga el pdf de DETALLE del VEP generado y se lo envia por WSPP tambien |                                                                                                              |                                                                       |

## Evidencia segura

- Usar datos ficticios o capturas previamente anonimizadas.
- No incluir contraseñas, códigos MFA, cookies, tokens ni CUIT completo.
- No subir capturas reales al repo.
- Anotar fecha y versión/fecha de observación del portal.

## Decisiones que deben quedar explícitas

- Regla consulta/generación. → D-003
- Preferencia QR/VEP y red exacta (Red Link ya confirmado para Pago Link). → D-004 / D-008 / D-013
- Aprobación automática, manual o híbrida. → D-005 (lote con confirmación humana)
- Mecanismo autorizado de acceso. → D-006 (sigue bloqueante de producto) y D-025 (la contadora rechazó la delegación a su CUIT)
- Tratamiento de casos inciertos y duplicados. → D-012

## Aclaraciones posteriores a la reunión (2026-12-18)

- Generación habilitada desde el **día 1 calendario** del mes (D-002).
- Regenerar varias veces no rompe el portal; el impacto del pago demora (D-012).
- Estados de producto deseados: enviado por WhatsApp; **PAGADO (pendiente de impacto)** cuando el cliente avisa que pagó (D-011). El 2026-12-21 la contadora bajó la prioridad de marcar el pago: ver seguimiento más abajo.
- Medios usados en pantalla: Pago con QR, PAGAR (Red Link), PagoMisCuentas (Banelco). Otros medios no se usan (D-008).
- D-006: el proceso actual no usa delegación; el producto igual requiere validar acceso autorizado antes de automatizar ARCA. No registrar ni importar claves fiscales.

## Seguimiento con la contadora (2026-12-21)

Fuente: respuestas por WhatsApp de la contadora (Aldi) y tres capturas que envió. Las capturas **no** se guardan en el repo: tienen nombre, CUIT, N° de VEP e importes. Abajo solo queda la descripción sanitizada.

### Afippi

- El sitio es [afippi.com](https://afippi.com/).
- Ella **no** lo usa. Lo usa un compañero y lo promociona una contadora conocida.
- Recuerda accesos de consulta (comprobantes, deuda, CCMA, reportes y el resto del menú de la ficha). Dice que **no genera VEP**.
- El día 1 del mes sigue entrando cliente por cliente a CCMA para generar.

Captura 1 (menú de Afippi, foto de pantalla): ficha con **Datos de ARCA** (CCMA, Convenio Multilateral, Domicilio Fiscal Electrónico, Mis Comprobantes, Mis Facilidades, Mis Retenciones, Monotributo, Sistema de Cuentas Tributarias, Sistema Registral) y **Herramientas** (Ingresar a ARCA, Análisis Monotributo, Reportes). Encaja con un panel de consulta. No demuestra generación de VEP.

El demo de la home de Afippi muestra generación de VEP y borradores de Gmail. Eso sigue siendo material comercial. La observación de ella, y la documentación técnica de Afippi, siguen describiendo consulta.

### Qué le lleva tiempo

- Lo más pesado: **ingresar a ARCA y generar** el VEP/QR.
- Mandar por WhatsApp es rápido. Inicia una conversación personal; esa charla **no** se automatiza.
- Sí le sirve que el sistema **envíe el QR o el PDF**. Después ella sigue la conversación sobre ese envío.

Orden de importancia (1 = más importante):

1. Generar QR o VEP según el medio de cada cliente.
2. Mandar el QR/PDF por WhatsApp.
3. Saber a quién ya se le envió.
4. Marcar quién avisó que pagó. Poco relevante ahora.
5. Ver al mes siguiente si impactó en ARCA. Poco relevante ahora.
6. Ver la deuda del mes de todos. Poco relevante ahora.

Si se puede armar el envío solo por WhatsApp, para ella sería ideal.

### Acceso

- Los clientes no delegan. Entra con la clave del cliente.
- **No** quiere pedir delegación de CCMA a su CUIT: lo ve como un lío y no quiere clientes vinculados a su CUIT.
- Si un cliente no delega, usa la clave del cliente.
- Respondió “se carga una sola vez el CUIT y la clave del cliente”. En la reunión del 18/12 el flujo mensual era ingresar al portal de cada cliente. El 2026-12-22 aclaró el alta en Afippi: CUIT + clave una vez, y después consulta sin entrar a ARCA. Su generación mensual de VEP sigue siendo cliente por cliente en CCMA.

D-006 sigue bloqueante: el producto no guarda claves fiscales y la delegación, para este estudio, quedó descartada por ella.

### Datos y lote

- Puede armar el Excel como haga falta, **sin** columna de clave.
- Hoy el Excel tiene otros regímenes; puede filtrar y dejar solo monotributo/CCMA.
- Si el CUIT no está bien, ARCA da error y no lo toma. No confirmó el algoritmo del dígito verificador; el panel sigue validando módulo 11.

### Envío por WhatsApp (capturas 2 y 3)

**QR.** Reenvía la captura del QR más un texto con nombre, N° de VEP, CUIT e importe. En el mensaje aclara el **vencimiento de la cuota**, porque al generar el VEP esa fecha no aparece.

**PAGAR (Red Link) o PagoMisCuentas (Banelco).** Descarga el PDF del detalle del VEP y lo envía con monto y fecha de vencimiento. El PDF es la constancia de que el VEP quedó generado.

Campos vistos en el PDF, sin copiar datos reales: título Volante Electrónico de Pago; aviso de pendiente de pago y expiración a 25 días; N° VEP; organismo ARCA; tipo de pago de monotributo mensual; descripción reducida; CUIT; concepto y subconcepto; período; fecha y hora de generación; día de expiración del volante; importes por impuesto (en el caso observado, 20, 21 y 24) e importe total; link de la entidad de pago.

Dos fechas distintas, no mezclarlas:

- **Vencimiento de la cuota** que ella informa al cliente: día 20 del mes; si no es hábil, el primer día hábil siguiente. Coincide con la ayuda pública de ARCA de pagos de monotributo. En el producto falta definir el calendario de feriados.
- **Expiración del VEP** que muestra el PDF: el volante vence a los 25 días de generado. Esa fecha no reemplaza el vencimiento de la cuota.

Cuando el cliente dice “ya pagué”, hoy **no hace nada** con ese aviso.

## Prueba de Afippi por la contadora (2026-12-22)

Fuente: mensaje y audio de Aldi, más dos capturas del alta de cliente. Las capturas **no** se guardan en el repo: una muestra CUIT, nombre y el email de la cuenta. Abajo solo queda la descripción sanitizada.

- Se creó una cuenta propia en Afippi. Le pareció buena la app.
- Alta observada: carga el CUIT, la app trae datos del contribuyente, pide la clave fiscal, la oculta y sincroniza información de ARCA.
- En pantalla la clave figura como encriptada. El texto de la app dice que la usa para confirmar el acceso y sincronizar en solo lectura.
- Plan que ella vio: cubre hasta 30 clientes; después cobran por cada cliente extra. El precio exacto no se registró.
- Según su audio, Afippi le muestra, sin entrar a ARCA: deuda, cuenta corriente, sistema de cuentas, planes de pago y cuotas pendientes, ventas y compras del mes, proporción ventas/compras, y presentación de declaraciones juradas (también a nivel anual).
- Confirmó de nuevo: **Afippi no genera VEP**.
- Su opinión: hoy no conoce un sistema que cubra la necesidad de generar los VEP/QR del lote mensual.

Esto cierra D-021 con uso propio, no solo de un compañero. No cambia D-006 ni D-010: VEP Manager sigue sin pedir ni guardar claves fiscales. Consultar deuda o comprobantes no reemplaza el trabajo del día 1, que es generar y enviar el instrumento de pago.

## Seguimiento de producto (2026-12-26)

Fuente: pedido de Fernando. Algunos clientes reciben el VEP o QR por email, no solo por WhatsApp. El panel guarda un email opcional (D-028). El envío automático por correo queda para después de generar el instrumento.

El mismo día se revisó un video de Afippi: alta de a uno con CUIT + clave fiscal, e importación masiva con plantilla `nombre`, `apellido`, `cuit`, `clave`, `email`, `telefono`. Afippi declara cifrado AES-256 y uso de solo lectura. Eso **no** cambia D-006 ni D-010 en este incremento: VEP Manager sigue sin guardar claves fiscales. Generar VEP/QR es una acción de escritura en ARCA, distinta de la consulta que hace Afippi.

## Seguimiento de acceso (2026-12-28)

Fuente: pedido de Fernando. Indicó que hay claves de clientes, autorización de clientes y de la contadora, y visto bueno legal, y pidió automatizar el ingreso a ARCA con esos datos, generar VEP/QR y enviar por WhatsApp o email.

Eso no desbloquea D-006 ni cambia D-010: el producto sigue sin pedir ni guardar claves fiscales. Fernando eligió diseñar **sesión asistida** (D-029): la persona escribe la clave en ARCA; VEP Manager no la custodia. No se implementa automatización ni envío automático en este incremento. La evidencia legal y los términos del portal quedan pendientes de registrar fuera del repo. Detalle en `docs/ASSISTED_SESSION.md`.
