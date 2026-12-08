import datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule, CellIsRule
from openpyxl.chart import BarChart, Reference

OUTPUT_PATH = "/home/ubuntu/plantilla_finanzas_personales.xlsx"

# Palette & Styles
FONT_NAME = "Arial"
FMT_ARS = '"$" #,##0.00;-"$" #,##0.00;"$" 0.00'
FMT_PCT = "0.0%"
FMT_DATE = "dd/mm/yyyy"
FMT_MONTH = "mmm-yyyy"
FMT_INT = "#,##0"
FMT_YEAR = "0"

NAVY = "1E3A5F"
SLATE = "2C5282"
SUB_BG = "E2E8F0"
INPUT_BG = "FFF9DB"
CALC_BG = "F8FAFC"
WHITE = "FFFFFF"
EST_BG = "EFF6FF"
REAL_BG = "ECFDF5"
RED_BG = "FEE2E2"
RED_TXT = "991B1B"
GREEN_BG = "DCFCE7"
GREEN_TXT = "166534"
BLUE_BG = "DBEAFE"
BLUE_TXT = "1E40AF"
AMBER_BG = "FEF3C7"
AMBER_TXT = "92400E"
BORDER_CLR = "CBD5E1"
DARK_TXT = "0F172A"
INPUT_TXT = "1D4ED8"
LINK_TXT = "047857"

thin_side = Side(style="thin", color=BORDER_CLR)
med_navy = Side(style="medium", color=NAVY)
border_cell = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)
border_total = Border(top=thin_side, bottom=med_navy, left=thin_side, right=thin_side)

fill_navy = PatternFill("solid", fgColor=NAVY)
fill_slate = PatternFill("solid", fgColor=SLATE)
fill_sub = PatternFill("solid", fgColor=SUB_BG)
fill_input = PatternFill("solid", fgColor=INPUT_BG)
fill_calc = PatternFill("solid", fgColor=CALC_BG)
fill_white = PatternFill("solid", fgColor=WHITE)
fill_est = PatternFill("solid", fgColor=EST_BG)
fill_real = PatternFill("solid", fgColor=REAL_BG)
fill_red = PatternFill("solid", fgColor=RED_BG)
fill_green = PatternFill("solid", fgColor=GREEN_BG)
fill_blue = PatternFill("solid", fgColor=BLUE_BG)
fill_amber = PatternFill("solid", fgColor=AMBER_BG)

font_title = Font(name=FONT_NAME, size=13, bold=True, color=WHITE)
font_sec = Font(name=FONT_NAME, size=10, bold=True, color=WHITE)
font_hdr = Font(name=FONT_NAME, size=10, bold=True, color=WHITE)
font_sub = Font(name=FONT_NAME, size=9, italic=True, color=DARK_TXT)
font_body = Font(name=FONT_NAME, size=10, color=DARK_TXT)
font_bold = Font(name=FONT_NAME, size=10, bold=True, color=DARK_TXT)
font_input = Font(name=FONT_NAME, size=10, color=INPUT_TXT)
font_input_bold = Font(name=FONT_NAME, size=10, bold=True, color=INPUT_TXT)
font_link = Font(name=FONT_NAME, size=10, color=LINK_TXT)
font_note = Font(name=FONT_NAME, size=9, color=AMBER_TXT)
font_note_bold = Font(name=FONT_NAME, size=9, bold=True, color=AMBER_TXT)
font_red_bold = Font(name=FONT_NAME, size=10, bold=True, color=RED_TXT)
font_green = Font(name=FONT_NAME, size=10, color=GREEN_TXT)
font_green_bold = Font(name=FONT_NAME, size=10, bold=True, color=GREEN_TXT)
font_blue = Font(name=FONT_NAME, size=10, color=BLUE_TXT)

al_left = Alignment(horizontal="left", vertical="center")
al_left_wrap = Alignment(horizontal="left", vertical="center", wrap_text=True)
al_center = Alignment(horizontal="center", vertical="center")
al_center_wrap = Alignment(horizontal="center", vertical="center", wrap_text=True)
al_right = Alignment(horizontal="right", vertical="center")


def style_banner(ws, cell_range, text, fill=fill_navy, font=font_title, height=28):
    ws.merge_cells(cell_range)
    top_left = cell_range.split(":")[0]
    c = ws[top_left]
    c.value = text
    c.font = font
    c.fill = fill
    c.alignment = al_left
    row_idx = c.row
    ws.row_dimensions[row_idx].height = height


def build_workbook(output_path=OUTPUT_PATH, extra_expense=None, extra_projection_item=None):
    wb = Workbook()
    ws_mov = wb.active
    ws_mov.title = "MOVIMIENTOS"
    ws_res = wb.create_sheet("RESUMEN MENSUAL")
    ws_proy = wb.create_sheet("PROYECCIÓN")
    ws_cfg = wb.create_sheet("CONFIGURACIÓN")

    for ws in [ws_mov, ws_res, ws_proy, ws_cfg]:
        ws.views.sheetView[0].showGridLines = True

    # =========================================================================
    # 4. CONFIGURACIÓN
    # =========================================================================
    style_banner(ws_cfg, "A1:C1", "CONFIGURACIÓN Y PARÁMETROS GENERALES")
    ws_cfg.merge_cells("A2:C2")
    ws_cfg["A2"] = "Editá las celdas amarillas. Los desplegables y fórmulas se actualizan automáticamente."
    ws_cfg["A2"].font = font_sub
    ws_cfg["A2"].fill = fill_sub
    ws_cfg["A2"].alignment = al_left_wrap
    ws_cfg.row_dimensions[2].height = 24

    # Section 1: Categorías y Presupuesto Mensual
    style_banner(ws_cfg, "A4:C4", "1. CATEGORÍAS Y PRESUPUESTO MENSUAL (ARS)", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Categoría", "Tipo sugerido", "Presupuesto mensual"], start=1):
        c = ws_cfg.cell(row=5, column=col, value=hdr)
        c.font = font_hdr
        c.fill = fill_navy
        c.alignment = al_center
        c.border = border_cell
    ws_cfg.row_dimensions[5].height = 22

    categorias = [
        ("Vivienda y Alquiler", "Gasto", 650000),
        ("Supermercado y Comida", "Gasto", 400000),
        ("Servicios e Internet", "Gasto", 120000),
        ("Transporte", "Gasto", 90000),
        ("Salud y Prepaga", "Gasto", 180000),
        ("Salidas y Ocio", "Gasto", 150000),
        ("Suscripciones y Tech", "Gasto", 80000),
        ("Indumentaria y Hogar", "Gasto", 100000),
        ("Educación", "Gasto", 70000),
        ("Otros Gastos", "Gasto", 80000),
        ("Sueldo / Honorarios", "Ingreso", 0),
        ("Otros Ingresos", "Ingreso", 0),
        (None, None, 0),
        (None, None, 0),
        (None, None, 0),
    ]
    for idx, (cat, tipo_sug, pres) in enumerate(categorias, start=6):
        c1 = ws_cfg.cell(row=idx, column=1, value=cat)
        c2 = ws_cfg.cell(row=idx, column=2, value=tipo_sug)
        c3 = ws_cfg.cell(row=idx, column=3, value=pres)
        for c, al in [(c1, al_left), (c2, al_center), (c3, al_right)]:
            c.font = font_input
            c.fill = fill_input
            c.alignment = al
            c.border = border_cell
        c3.number_format = FMT_ARS
        ws_cfg.row_dimensions[idx].height = 20

    ws_cfg["A21"] = "Total Presupuesto Mensual"
    ws_cfg["B21"] = ""
    ws_cfg["C21"] = "=SUM(C6:C20)"
    for col, al in [(1, al_left), (2, al_center), (3, al_right)]:
        c = ws_cfg.cell(row=21, column=col)
        c.font = font_bold
        c.fill = fill_sub
        c.alignment = al
        c.border = border_total
    ws_cfg["C21"].number_format = FMT_ARS
    ws_cfg.row_dimensions[21].height = 22

    # Section 2: Medios de pago y listas del sistema
    style_banner(ws_cfg, "A23:C23", "2. MEDIOS DE PAGO Y LISTAS DESPLEGABLES", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Medio de pago", "Tipo movimiento", "Tipo de gasto"], start=1):
        c = ws_cfg.cell(row=24, column=col, value=hdr)
        c.font = font_hdr
        c.fill = fill_navy
        c.alignment = al_center
        c.border = border_cell
    ws_cfg.row_dimensions[24].height = 22

    medios = [
        "Transferencia",
        "Débito",
        "Tarjeta de Crédito",
        "Efectivo",
        "Billetera Virtual",
        "Débito Automático",
        None, None, None, None,
    ]
    tipos_mov = ["Ingreso", "Gasto"]
    tipos_gasto = ["Fijo", "Variable", "Extraordinario"]

    for i in range(10):
        r = 25 + i
        c1 = ws_cfg.cell(row=r, column=1, value=medios[i])
        c1.font = font_input
        c1.fill = fill_input
        c1.alignment = al_left
        c1.border = border_cell

        c2 = ws_cfg.cell(row=r, column=2, value=tipos_mov[i] if i < len(tipos_mov) else None)
        c2.font = font_body if i < len(tipos_mov) else font_body
        c2.fill = fill_calc if i < len(tipos_mov) else fill_white
        c2.alignment = al_center
        c2.border = border_cell

        c3 = ws_cfg.cell(row=r, column=3, value=tipos_gasto[i] if i < len(tipos_gasto) else None)
        c3.font = font_body
        c3.fill = fill_calc if i < len(tipos_gasto) else fill_white
        c3.alignment = al_center
        c3.border = border_cell
        ws_cfg.row_dimensions[r].height = 20

    # Section 3: Meses y Años
    style_banner(ws_cfg, "A36:C36", "3. MESES Y AÑOS PARA SELECTORES", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Mes", "N° Mes", "Año"], start=1):
        c = ws_cfg.cell(row=37, column=col, value=hdr)
        c.font = font_hdr
        c.fill = fill_navy
        c.alignment = al_center
        c.border = border_cell
    ws_cfg.row_dimensions[37].height = 22

    meses = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ]
    anios = [2024, 2025, 2026, 2027, 2028, 2029, 2030]
    for i, mes in enumerate(meses):
        r = 38 + i
        c1 = ws_cfg.cell(row=r, column=1, value=mes)
        c2 = ws_cfg.cell(row=r, column=2, value=i + 1)
        c3 = ws_cfg.cell(row=r, column=3, value=anios[i] if i < len(anios) else None)
        c1.font, c1.fill, c1.alignment, c1.border = font_body, fill_calc, al_left, border_cell
        c2.font, c2.fill, c2.alignment, c2.border = font_body, fill_calc, al_center, border_cell
        c3.font = font_input if i < len(anios) else font_body
        c3.fill = fill_input if i < len(anios) else fill_white
        c3.alignment = al_center
        c3.border = border_cell
        c3.number_format = FMT_YEAR
        ws_cfg.row_dimensions[r].height = 19

    # Section 4: Supuestos de Proyección
    style_banner(ws_cfg, "A51:C51", "4. SUPUESTOS DE PROYECCIÓN (12 MESES)", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Parámetro", "Valor", "Nota"], start=1):
        c = ws_cfg.cell(row=52, column=col, value=hdr)
        c.font = font_hdr
        c.fill = fill_navy
        c.alignment = al_center
        c.border = border_cell
    ws_cfg.row_dimensions[52].height = 22

    supuestos = [
        ("Saldo inicial (ARS)", 1200000, FMT_ARS, "Dinero disponible al inicio"),
        ("Ingreso mensual estimado (ARS)", 2800000, FMT_ARS, "Ingreso proyectado por mes"),
        ("Gastos fijos mensuales (ARS)", 950000, FMT_ARS, "Alquiler, servicios, prepaga, etc."),
        ("Ajuste mensual de gastos (%)", 0.0, FMT_PCT, "0% inicial; se aplica compuesto"),
        ("Estimación manual g. variables", 600000, FMT_ARS, "Respaldo si faltan 3 meses con datos"),
        ("Mes de inicio proyección", datetime.date(2026, 12, 1), FMT_DATE, "Primer día del mes inicial"),
    ]
    for idx, (lbl, val, fmt, nota) in enumerate(supuestos, start=53):
        c1 = ws_cfg.cell(row=idx, column=1, value=lbl)
        c2 = ws_cfg.cell(row=idx, column=2, value=val)
        c3 = ws_cfg.cell(row=idx, column=3, value=nota)
        c1.font, c1.fill, c1.alignment, c1.border = font_bold, fill_calc, al_left, border_cell
        c2.font, c2.fill, c2.alignment, c2.border = font_input_bold, fill_input, al_right, border_cell
        c2.number_format = fmt
        c3.font, c3.fill, c3.alignment, c3.border = font_sub, fill_white, al_left_wrap, border_cell
        ws_cfg.row_dimensions[idx].height = 22

    # Section 5: Cómo usar
    style_banner(ws_cfg, "A60:C60", "5. CÓMO USAR ESTA PLANTILLA", fill=fill_slate, font=font_sec, height=22)
    instrucciones = [
        "1. Personalizá categorías, presupuestos, medios de pago y supuestos en esta pestaña.",
        "2. Cargá cada operación en MOVIMIENTOS siempre con monto POSITIVO (Tipo indica Ingreso/Gasto).",
        "3. Para borrar los datos [EJEMPLO]: seleccioná A2:G11 y borrá el CONTENIDO. Nunca elimines filas.",
        "4. En RESUMEN MENSUAL elegí Mes y Año para ver totales, presupuestos y gráficos.",
        "5. En PROYECCIÓN cargá gastos extraordinarios en su tabla y revisá el saldo acumulado a 12 meses.",
        "6. Compatible con Excel y Google Sheets (sin macros ni funciones exclusivas).",
    ]
    for i, txt in enumerate(instrucciones, start=61):
        ws_cfg.merge_cells(f"A{i}:C{i}")
        c = ws_cfg[f"A{i}"]
        c.value = txt
        c.font = font_body
        c.fill = fill_white
        c.alignment = al_left_wrap
        ws_cfg.row_dimensions[i].height = 24

    # Section 6: Leyenda de colores
    style_banner(ws_cfg, "A68:C68", "6. LEYENDA DE COLORES", fill=fill_slate, font=font_sec, height=22)
    leyenda = [
        ("Entrada (editable)", fill_input, font_input_bold, "Celdas que completás o modificás vos."),
        ("Calculado (fórmula)", fill_calc, font_body, "Celdas automáticas; no sobrescribir."),
        ("Real / Dentro de pres.", fill_green, font_green_bold, "Dato real registrado o gasto dentro del presupuesto."),
        ("Estimado (proyección)", fill_est, font_blue, "Valores proyectados según supuestos."),
        ("Alerta / Excedido", fill_red, font_red_bold, "Presupuesto superado o saldo acumulado negativo."),
    ]
    for i, (etq, fl, fnt, desc) in enumerate(leyenda, start=69):
        c1 = ws_cfg.cell(row=i, column=1, value=etq)
        c1.fill, c1.font, c1.alignment, c1.border = fl, fnt, al_center, border_cell
        ws_cfg.merge_cells(f"B{i}:C{i}")
        c2 = ws_cfg.cell(row=i, column=2, value=desc)
        c2.fill, c2.font, c2.alignment, c2.border = fill_white, font_body, al_left_wrap, border_cell
        ws_cfg.cell(row=i, column=3).border = border_cell
        ws_cfg.row_dimensions[i].height = 21

    ws_cfg.column_dimensions["A"].width = 28
    ws_cfg.column_dimensions["B"].width = 20
    ws_cfg.column_dimensions["C"].width = 28

    # Defined Names (pointing to CONFIGURACIÓN)
    named_ranges = {
        "ListaCategorias": "'CONFIGURACIÓN'!$A$6:$A$20",
        "ListaMediosPago": "'CONFIGURACIÓN'!$A$25:$A$34",
        "ListaTipos": "'CONFIGURACIÓN'!$B$25:$B$26",
        "ListaTiposGasto": "'CONFIGURACIÓN'!$C$25:$C$27",
        "ListaMeses": "'CONFIGURACIÓN'!$A$38:$A$49",
        "ListaAnios": "'CONFIGURACIÓN'!$C$38:$C$44",
    }
    for name, ref in named_ranges.items():
        wb.defined_names.add(DefinedName(name=name, attr_text=ref))

    # =========================================================================
    # 1. MOVIMIENTOS
    # =========================================================================
    mov_headers = [
        "Fecha", "Tipo", "Categoría", "Descripción",
        "Medio de pago", "Monto", "Tipo de gasto"
    ]
    for col, hdr in enumerate(mov_headers, start=1):
        c = ws_mov.cell(row=1, column=col, value=hdr)
        c.font = font_hdr
        c.fill = fill_navy
        c.alignment = al_center_wrap
        c.border = border_cell
    ws_mov.row_dimensions[1].height = 26

    ejemplos = [
        (datetime.date(2026, 9, 10), "Ingreso", "Sueldo / Honorarios", "[EJEMPLO] Sueldo septiembre", "Transferencia", 2750000, None),
        (datetime.date(2026, 9, 15), "Gasto", "Supermercado y Comida", "[EJEMPLO] Compra mensual súper", "Débito", 360000, "Variable"),
        (datetime.date(2026, 10, 5), "Ingreso", "Sueldo / Honorarios", "[EJEMPLO] Sueldo octubre", "Transferencia", 2800000, None),
        (datetime.date(2026, 10, 12), "Gasto", "Vivienda y Alquiler", "[EJEMPLO] Alquiler octubre", "Transferencia", 650000, "Fijo"),
        (datetime.date(2026, 10, 20), "Gasto", "Supermercado y Comida", "[EJEMPLO] Súper y verdulería", "Billetera Virtual", 420000, "Variable"),
        (datetime.date(2026, 11, 4), "Ingreso", "Sueldo / Honorarios", "[EJEMPLO] Sueldo noviembre", "Transferencia", 2850000, None),
        (datetime.date(2026, 11, 6), "Gasto", "Vivienda y Alquiler", "[EJEMPLO] Alquiler noviembre", "Transferencia", 650000, "Fijo"),
        (datetime.date(2026, 11, 14), "Gasto", "Supermercado y Comida", "[EJEMPLO] Compra súper noviembre", "Tarjeta de Crédito", 430000, "Variable"),
        (datetime.date(2026, 11, 22), "Gasto", "Servicios e Internet", "[EJEMPLO] Luz, gas y fibra óptica", "Débito Automático", 115000, "Fijo"),
        (datetime.date(2026, 12, 3), "Gasto", "Salidas y Ocio", "[EJEMPLO] Cena con amigos", "Billetera Virtual", 65000, "Variable"),
    ]
    if extra_expense is not None:
        ejemplos.append(extra_expense)

    for idx, row_data in enumerate(ejemplos, start=2):
        for col, val in enumerate(row_data, start=1):
            c = ws_mov.cell(row=idx, column=col, value=val)
            c.font = font_input
            c.fill = fill_input
            c.border = border_cell
            if col == 1:
                c.number_format = FMT_DATE
                c.alignment = al_center
            elif col in (2, 7):
                c.alignment = al_center
            elif col == 6:
                c.number_format = FMT_ARS
                c.alignment = al_right
            else:
                c.alignment = al_left
        ws_mov.row_dimensions[idx].height = 20

    # Pre-format empty input rows up to row 150 (light weight, ready to use)
    start_empty = 2 + len(ejemplos)
    for r in range(start_empty, 151):
        for col in range(1, 8):
            c = ws_mov.cell(row=r, column=col)
            c.font = font_input
            c.fill = fill_white if r % 2 == 0 else fill_calc
            c.border = border_cell
            if col == 1:
                c.number_format = FMT_DATE
                c.alignment = al_center
            elif col in (2, 7):
                c.alignment = al_center
            elif col == 6:
                c.number_format = FMT_ARS
                c.alignment = al_right
            else:
                c.alignment = al_left

    # Visible note explaining how to delete [EJEMPLO] rows (placed neatly outside table A:G)
    ws_mov["I1"] = "CÓMO BORRAR LOS [EJEMPLO]"
    ws_mov["I1"].font = font_note_bold
    ws_mov["I1"].fill = fill_amber
    ws_mov["I1"].alignment = al_center
    ws_mov["I1"].border = border_cell

    ws_mov.merge_cells("I2:I6")
    ws_mov["I2"] = (
        "Las filas 2 a 11 son datos ficticios marcados con \"[EJEMPLO]\".\n"
        "Para empezar a usar la planilla, seleccioná el rango A2:G11 y borrá solo el CONTENIDO "
        "(tecla Suprimir / Borrar). NUNCA elimines filas completas ni borres fórmulas de otras pestañas."
    )
    ws_mov["I2"].font = font_note
    ws_mov["I2"].fill = fill_amber
    ws_mov["I2"].alignment = al_left_wrap
    for r in range(2, 7):
        ws_mov[f"I{r}"].border = border_cell

    # Data Validations on MOVIMIENTOS (rows 2 to 5000)
    dv_fecha = DataValidation(
        type="date", operator="between",
        formula1="2020-01-01", formula2="2040-12-31", allow_blank=True
    )
    dv_fecha.errorStyle = "stop"
    dv_fecha.errorTitle = "Fecha inválida"
    dv_fecha.error = "Ingresá una fecha válida en formato dd/mm/aaaa."
    ws_mov.add_data_validation(dv_fecha)
    dv_fecha.add("A2:A5000")

    dv_tipo = DataValidation(type="list", formula1="=ListaTipos", allow_blank=True)
    dv_tipo.errorTitle = "Tipo inválido"
    dv_tipo.error = "Elegí Ingreso o Gasto de la lista."
    ws_mov.add_data_validation(dv_tipo)
    dv_tipo.add("B2:B5000")

    dv_cat = DataValidation(type="list", formula1="=ListaCategorias", allow_blank=True)
    dv_cat.errorTitle = "Categoría inválida"
    dv_cat.error = "Elegí una categoría de la lista (editable en CONFIGURACIÓN)."
    ws_mov.add_data_validation(dv_cat)
    dv_cat.add("C2:C5000")

    dv_medio = DataValidation(type="list", formula1="=ListaMediosPago", allow_blank=True)
    dv_medio.errorTitle = "Medio de pago inválido"
    dv_medio.error = "Elegí un medio de pago de la lista (editable en CONFIGURACIÓN)."
    ws_mov.add_data_validation(dv_medio)
    dv_medio.add("E2:E5000")

    dv_monto = DataValidation(
        type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True
    )
    dv_monto.errorStyle = "stop"
    dv_monto.errorTitle = "Monto inválido"
    dv_monto.error = "Cargá todos los montos en POSITIVO (>= 0). La columna Tipo indica Ingreso o Gasto."
    ws_mov.add_data_validation(dv_monto)
    dv_monto.add("F2:F5000")

    dv_tgasto = DataValidation(type="list", formula1="=ListaTiposGasto", allow_blank=True)
    dv_tgasto.promptTitle = "Solo para Gastos"
    dv_tgasto.prompt = "Elegí Fijo, Variable o Extraordinario. Dejar vacío si Tipo = Ingreso."
    dv_tgasto.errorStyle = "stop"
    dv_tgasto.errorTitle = "Tipo de gasto inválido"
    dv_tgasto.error = "Solo aplica a Gastos (Fijo, Variable o Extraordinario). En Ingresos dejalo vacío."
    ws_mov.add_data_validation(dv_tgasto)
    dv_tgasto.add("G2:G5000")

    ws_mov.freeze_panes = "A2"
    ws_mov.auto_filter.ref = "A1:G5000"

    mov_widths = {"A": 13, "B": 11, "C": 23, "D": 31, "E": 19, "F": 16, "G": 15, "H": 2, "I": 34}
    for col_l, w in mov_widths.items():
        ws_mov.column_dimensions[col_l].width = w

    # =========================================================================
    # 2. RESUMEN MENSUAL
    # =========================================================================
    style_banner(ws_res, "A1:E1", "RESUMEN MENSUAL DE FINANZAS PERSONALES")

    # Selectors row 3
    ws_res["A3"] = "Mes:"
    ws_res["A3"].font, ws_res["A3"].alignment = font_bold, al_right
    ws_res["B3"] = "Noviembre"
    ws_res["B3"].font, ws_res["B3"].fill, ws_res["B3"].alignment, ws_res["B3"].border = (
        font_input_bold, fill_input, al_center, border_cell
    )

    ws_res["C3"] = "Año:"
    ws_res["C3"].font, ws_res["C3"].alignment = font_bold, al_right
    ws_res["D3"] = 2026
    ws_res["D3"].font, ws_res["D3"].fill, ws_res["D3"].alignment, ws_res["D3"].border = (
        font_input_bold, fill_input, al_center, border_cell
    )
    ws_res["D3"].number_format = FMT_YEAR

    ws_res["E3"] = "=DATE(D3,MATCH(B3,ListaMeses,0),1)"
    ws_res["E3"].font, ws_res["E3"].fill, ws_res["E3"].alignment, ws_res["E3"].border = (
        font_bold, fill_calc, al_center, border_cell
    )
    ws_res["E3"].number_format = FMT_MONTH
    ws_res.row_dimensions[3].height = 24

    dv_sel_mes = DataValidation(type="list", formula1="=ListaMeses", allow_blank=False)
    ws_res.add_data_validation(dv_sel_mes)
    dv_sel_mes.add("B3")

    dv_sel_anio = DataValidation(type="list", formula1="=ListaAnios", allow_blank=False)
    ws_res.add_data_validation(dv_sel_anio)
    dv_sel_anio.add("D3")

    # KPI Summary Block (Rows 5-8)
    style_banner(ws_res, "A5:E5", "BALANCE DEL MES SELECCIONADO", fill=fill_slate, font=font_sec, height=22)

    kpis_left = [
        (6, "Total ingresos del mes", '=SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Ingreso",MOVIMIENTOS!$A$2:$A$5000,">="&$E$3,MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH($E$3,0))', FMT_ARS),
        (7, "Total gastos del mes", '=SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$A$2:$A$5000,">="&$E$3,MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH($E$3,0))', FMT_ARS),
        (8, "Saldo del mes", "=B6-B7", FMT_ARS),
    ]
    kpis_right = [
        (6, "Movimientos del mes", '=COUNTIFS(MOVIMIENTOS!$A$2:$A$5000,">="&$E$3,MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH($E$3,0))', FMT_INT),
        (7, "% del ingreso gastado", "=IF(B6=0,0,B7/B6)", FMT_PCT),
        (8, "Resultado", '=IF(B8>=0,"Superávit","Déficit")', "@"),
    ]
    for r, lbl, form, fmt in kpis_left:
        c_lbl = ws_res.cell(row=r, column=1, value=lbl)
        c_val = ws_res.cell(row=r, column=2, value=form)
        c_lbl.font = font_bold if r == 8 else font_body
        c_lbl.fill = fill_sub if r == 8 else fill_calc
        c_lbl.alignment, c_lbl.border = al_left, border_cell
        c_val.font = font_bold
        c_val.fill = fill_sub if r == 8 else fill_white
        c_val.alignment, c_val.border = al_right, border_cell
        c_val.number_format = fmt
        ws_res.row_dimensions[r].height = 22

    for r, lbl, form, fmt in kpis_right:
        c_lbl = ws_res.cell(row=r, column=3, value=lbl)
        ws_res.merge_cells(f"D{r}:E{r}")
        c_val = ws_res.cell(row=r, column=4, value=form)
        c_lbl.font = font_body
        c_lbl.fill = fill_calc
        c_lbl.alignment, c_lbl.border = al_left, border_cell
        c_val.font = font_bold
        c_val.fill = fill_white
        c_val.alignment, c_val.border = al_right if fmt != "@" else al_center, border_cell
        ws_res.cell(row=r, column=5).border = border_cell
        if fmt != "@":
            c_val.number_format = fmt

    # Conditional formatting for Saldo del mes (B8)
    ws_res.conditional_formatting.add(
        "B8", CellIsRule(operator="lessThan", formula=["0"], fill=fill_red, font=font_red_bold)
    )
    ws_res.conditional_formatting.add(
        "B8", CellIsRule(operator="greaterThanOrEqual", formula=["0"], fill=fill_green, font=font_green_bold)
    )

    # Table 1: Gastos por Categoría vs Presupuesto (Rows 10-27)
    style_banner(ws_res, "A10:E10", "GASTOS POR CATEGORÍA VS PRESUPUESTO", fill=fill_slate, font=font_sec, height=22)
    cat_hdrs = ["Categoría", "Presupuesto", "Gastado", "Diferencia", "% Usado"]
    for col, hdr in enumerate(cat_hdrs, start=1):
        c = ws_res.cell(row=11, column=col, value=hdr)
        c.font, c.fill, c.alignment, c.border = font_hdr, fill_navy, al_center, border_cell
    ws_res.row_dimensions[11].height = 22

    for idx in range(15):
        r = 12 + idx
        cr = 6 + idx
        c_cat = ws_res.cell(row=r, column=1, value=f"=IF('CONFIGURACIÓN'!A{cr}=\"\",\"\",'CONFIGURACIÓN'!A{cr})")
        c_pre = ws_res.cell(row=r, column=2, value=f"=IF(A{r}=\"\",0,'CONFIGURACIÓN'!C{cr})")
        c_gas = ws_res.cell(
            row=r, column=3,
            value=f'=IF(A{r}="",0,SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$C$2:$C$5000,A{r},MOVIMIENTOS!$A$2:$A$5000,">="&$E$3,MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH($E$3,0)))'
        )
        c_dif = ws_res.cell(row=r, column=4, value=f'=IF(A{r}="",0,B{r}-C{r})')
        c_pct = ws_res.cell(row=r, column=5, value=f'=IF(OR(A{r}="",B{r}=0),0,C{r}/B{r})')

        row_fill = fill_white if r % 2 == 0 else fill_calc
        for col_i, cell in enumerate([c_cat, c_pre, c_gas, c_dif, c_pct], start=1):
            cell.font = font_link if col_i in (1, 2) else font_body
            cell.fill = row_fill
            cell.border = border_cell
            cell.alignment = al_left if col_i == 1 else al_right
        c_pre.number_format = FMT_ARS
        c_gas.number_format = FMT_ARS
        c_dif.number_format = FMT_ARS
        c_pct.number_format = FMT_PCT
        ws_res.row_dimensions[r].height = 20

    # Total row 27
    ws_res["A27"] = "TOTAL"
    ws_res["B27"] = "=SUM(B12:B26)"
    ws_res["C27"] = "=SUM(C12:C26)"
    ws_res["D27"] = "=B27-C27"
    ws_res["E27"] = "=IF(B27=0,0,C27/B27)"
    for col_i in range(1, 6):
        c = ws_res.cell(row=27, column=col_i)
        c.font, c.fill, c.border = font_bold, fill_sub, border_total
        c.alignment = al_left if col_i == 1 else al_right
    for col_l in ["B", "C", "D"]:
        ws_res[f"{col_l}27"].number_format = FMT_ARS
    ws_res["E27"].number_format = FMT_PCT
    ws_res.row_dimensions[27].height = 22

    # Conditional formatting: Over-budget RED, Within-budget GREEN
    ws_res.conditional_formatting.add(
        "C12:E26",
        FormulaRule(formula=['AND($A12<>"",$B12>0,$C12>$B12)'], fill=fill_red, font=font_red_bold)
    )
    ws_res.conditional_formatting.add(
        "C12:E26",
        FormulaRule(formula=['AND($A12<>"",$B12>0,$C12>0,$C12<=$B12)'], fill=fill_green, font=font_green)
    )

    # Table 2: Ingresos vs Gastos por Mes (Año seleccionado) — Rows 29-43
    style_banner(ws_res, "A29:E29", "EVOLUCIÓN MENSUAL: INGRESOS VS GASTOS (AÑO SELECCIONADO)", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Mes", "Ingresos", "Gastos", "Saldo", "% Ahorro"], start=1):
        c = ws_res.cell(row=30, column=col, value=hdr)
        c.font, c.fill, c.alignment, c.border = font_hdr, fill_navy, al_center, border_cell
    ws_res.row_dimensions[30].height = 22

    for m in range(1, 13):
        r = 30 + m
        cfg_r = 37 + m
        c_m = ws_res.cell(row=r, column=1, value=f"='CONFIGURACIÓN'!A{cfg_r}")
        c_i = ws_res.cell(
            row=r, column=2,
            value=f'=SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Ingreso",MOVIMIENTOS!$A$2:$A$5000,">="&DATE($D$3,{m},1),MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(DATE($D$3,{m},1),0))'
        )
        c_g = ws_res.cell(
            row=r, column=3,
            value=f'=SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$A$2:$A$5000,">="&DATE($D$3,{m},1),MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(DATE($D$3,{m},1),0))'
        )
        c_s = ws_res.cell(row=r, column=4, value=f"=B{r}-C{r}")
        c_a = ws_res.cell(row=r, column=5, value=f"=IF(B{r}=0,0,D{r}/B{r})")

        row_fill = fill_white if r % 2 == 0 else fill_calc
        for col_i, cell in enumerate([c_m, c_i, c_g, c_s, c_a], start=1):
            cell.font = font_link if col_i == 1 else font_body
            cell.fill = row_fill
            cell.border = border_cell
            cell.alignment = al_left if col_i == 1 else al_right
        for cell in [c_i, c_g, c_s]:
            cell.number_format = FMT_ARS
        c_a.number_format = FMT_PCT
        ws_res.row_dimensions[r].height = 19

    ws_res["A43"] = "TOTAL ANUAL"
    ws_res["B43"] = "=SUM(B31:B42)"
    ws_res["C43"] = "=SUM(C31:C42)"
    ws_res["D43"] = "=B43-C43"
    ws_res["E43"] = "=IF(B43=0,0,D43/B43)"
    for col_i in range(1, 6):
        c = ws_res.cell(row=43, column=col_i)
        c.font, c.fill, c.border = font_bold, fill_sub, border_total
        c.alignment = al_left if col_i == 1 else al_right
    for col_l in ["B", "C", "D"]:
        ws_res[f"{col_l}43"].number_format = FMT_ARS
    ws_res["E43"].number_format = FMT_PCT
    ws_res.row_dimensions[43].height = 22

    # Native Charts on RESUMEN MENSUAL (placed cleanly below tables)
    # Chart (a): Gastos por categoría del mes seleccionado (Horizontal Bar)
    chart_cat = BarChart()
    chart_cat.type = "bar"
    chart_cat.style = 10
    chart_cat.title = "Gastos por Categoría (Mes Seleccionado)"
    chart_cat.y_axis.title = "Categoría"
    chart_cat.x_axis.title = "Monto (ARS)"
    chart_cat.x_axis.number_format = '"$" #,##0'
    chart_cat.legend = None
    data_cat = Reference(ws_res, min_col=3, min_row=11, max_row=21)
    cats_cat = Reference(ws_res, min_col=1, min_row=12, max_row=21)
    chart_cat.add_data(data_cat, titles_from_data=True)
    chart_cat.set_categories(cats_cat)
    chart_cat.series[0].graphicalProperties.solidFill = "2C5282"
    chart_cat.width = 16.5
    chart_cat.height = 10.0
    ws_res.add_chart(chart_cat, "A45")

    # Chart (b): Ingresos vs Gastos por Mes (Año seleccionado)
    chart_ig = BarChart()
    chart_ig.type = "col"
    chart_ig.grouping = "clustered"
    chart_ig.style = 10
    chart_ig.title = "Ingresos vs Gastos por Mes (Año Seleccionado)"
    chart_ig.x_axis.title = "Mes"
    chart_ig.y_axis.title = "Monto (ARS)"
    chart_ig.y_axis.number_format = '"$" #,##0'
    data_ig = Reference(ws_res, min_col=2, max_col=3, min_row=30, max_row=42)
    cats_ig = Reference(ws_res, min_col=1, min_row=31, max_row=42)
    chart_ig.add_data(data_ig, titles_from_data=True)
    chart_ig.set_categories(cats_ig)
    chart_ig.series[0].graphicalProperties.solidFill = "16A34A"
    chart_ig.series[1].graphicalProperties.solidFill = "DC2626"
    chart_ig.width = 16.5
    chart_ig.height = 10.0
    ws_res.add_chart(chart_ig, "A67")

    res_widths = {"A": 25, "B": 17, "C": 17, "D": 17, "E": 13}
    for col_l, w in res_widths.items():
        ws_res.column_dimensions[col_l].width = w

    # =========================================================================
    # 3. PROYECCIÓN
    # =========================================================================
    style_banner(ws_proy, "A1:H1", "PROYECCIÓN FINANCIERA A 12 MESES")

    # Top Left: Active Assumptions (linked to CONFIGURACIÓN)
    style_banner(ws_proy, "A3:C3", "SUPUESTOS (EDITAR EN CONFIGURACIÓN)", fill=fill_slate, font=font_sec, height=22)
    # Top Right: Auto variable expense calculation
    style_banner(ws_proy, "E3:H3", "SUGERENCIA AUTOMÁTICA DE GASTOS VARIABLES", fill=fill_slate, font=font_sec, height=22)

    proy_params = [
        (4, "Saldo inicial", "='CONFIGURACIÓN'!B53", FMT_ARS),
        (5, "Ingreso mensual estimado", "='CONFIGURACIÓN'!B54", FMT_ARS),
        (6, "Gastos fijos mensuales", "='CONFIGURACIÓN'!B55", FMT_ARS),
        (7, "Ajuste mensual gastos (%)", "='CONFIGURACIÓN'!B56", FMT_PCT),
        (8, "Est. manual g. variables", "='CONFIGURACIÓN'!B57", FMT_ARS),
        (9, "Mes inicio proyección", "='CONFIGURACIÓN'!B58", FMT_MONTH),
    ]
    for r, lbl, form, fmt in proy_params:
        ws_proy.merge_cells(f"A{r}:B{r}")
        c_lbl = ws_proy.cell(row=r, column=1, value=lbl)
        c_val = ws_proy.cell(row=r, column=3, value=form)
        c_lbl.font, c_lbl.fill, c_lbl.alignment, c_lbl.border = font_bold, fill_calc, al_left, border_cell
        ws_proy.cell(row=r, column=2).border = border_cell
        c_val.font, c_val.fill, c_val.alignment, c_val.border = font_link, fill_white, al_right, border_cell
        c_val.number_format = fmt
        ws_proy.row_dimensions[r].height = 21

    # Right side: Variable Expense auto-suggestion
    var_rows = [
        (4, "Meses completos con datos", '=COUNTIF(B38:B43,">0")', FMT_INT),
        (5, "Prom. últ. 3 meses con datos", '=IF(G4>=3,SUMIFS(C38:C43,D38:D43,">=1",D38:D43,"<=3")/3,"Sin historial (mín. 3 meses): usar estimación manual")', FMT_ARS),
        (6, "Gasto variable base usado", "=IF(ISNUMBER(G5),G5,C8)", FMT_ARS),
        (7, "Fuente aplicada", '=IF(ISNUMBER(G5),"Promedio histórico (3 meses)","Estimación manual (respaldo)")', "@"),
    ]
    for r, lbl, form, fmt in var_rows:
        ws_proy.merge_cells(f"E{r}:F{r}")
        ws_proy.merge_cells(f"G{r}:H{r}")
        c_lbl = ws_proy.cell(row=r, column=5, value=lbl)
        c_val = ws_proy.cell(row=r, column=7, value=form)
        c_lbl.font, c_lbl.fill, c_lbl.alignment, c_lbl.border = font_body, fill_calc, al_left, border_cell
        ws_proy.cell(row=r, column=6).border = border_cell
        c_val.font = font_bold if r == 6 else font_body
        c_val.fill = fill_est if r == 6 else fill_white
        c_val.alignment = al_right if fmt != "@" else al_center
        c_val.border = border_cell
        ws_proy.cell(row=r, column=8).border = border_cell
        if fmt != "@":
            c_val.number_format = fmt

    # Mini Legend right side rows 8-9
    ws_proy.merge_cells("E8:H8")
    ws_proy["E8"] = "Colores: Celeste = Estimado | Verde = Real | Rojo = Saldo acumulado negativo"
    ws_proy["E8"].font = font_sub
    ws_proy["E8"].fill = fill_sub
    ws_proy["E8"].alignment = al_center_wrap
    ws_proy.merge_cells("E9:H9")
    ws_proy["E9"] = "El % de ajuste se aplica compuesto mes a mes sobre gastos estimados."
    ws_proy["E9"].font = font_sub
    ws_proy["E9"].fill = fill_white
    ws_proy["E9"].alignment = al_center_wrap

    # Main 12-Month Projection Table (Rows 11-25)
    style_banner(ws_proy, "A11:H11", "PROYECCIÓN MENSUAL (PRÓXIMOS 12 MESES)", fill=fill_slate, font=font_sec, height=22)
    proy_hdrs = [
        "Mes", "Ingresos estimados", "Gastos fijos", "Gastos variables",
        "Gastos extraordinarios", "Saldo mensual", "Saldo acumulado", "Base"
    ]
    for col, hdr in enumerate(proy_hdrs, start=1):
        c = ws_proy.cell(row=12, column=col, value=hdr)
        c.font, c.fill, c.alignment, c.border = font_hdr, fill_navy, al_center_wrap, border_cell
    ws_proy.row_dimensions[12].height = 28

    for k in range(12):
        r = 13 + k
        # Col A: Mes
        c_mes = ws_proy.cell(row=r, column=1, value="=$C$9" if k == 0 else f"=EDATE(A{r-1},1)")
        # Col H: Base (Real vs Estimado)
        c_base = ws_proy.cell(
            row=r, column=8,
            value=f'=IF(AND(A{r}<DATE(YEAR(TODAY()),MONTH(TODAY()),1),COUNTIFS(MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0))>0),"Real","Estimado")'
        )
        # Col B: Ingresos estimados
        c_ing = ws_proy.cell(
            row=r, column=2,
            value=f'=IF(H{r}="Real",SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Ingreso",MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0)),$C$5)'
        )
        # Col C: Gastos fijos (with compound monthly adjustment)
        c_fij = ws_proy.cell(
            row=r, column=3,
            value=f'=IF(H{r}="Real",SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$G$2:$G$5000,"Fijo",MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0)),$C$6*(1+$C$7)^(ROW()-13))'
        )
        # Col D: Gastos variables (with compound monthly adjustment)
        c_var = ws_proy.cell(
            row=r, column=4,
            value=f'=IF(H{r}="Real",SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$G$2:$G$5000,"Variable",MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0)),$G$6*(1+$C$7)^(ROW()-13))'
        )
        # Col E: Gastos extraordinarios (from manual table A29:B34 + any real extraordinarios)
        c_ext = ws_proy.cell(
            row=r, column=5,
            value=f'=IF(H{r}="Real",SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$G$2:$G$5000,"Extraordinario",MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0)),0)+SUMIFS($B$29:$B$34,$A$29:$A$34,">="&A{r},$A$29:$A$34,"<="&EOMONTH(A{r},0))'
        )
        # Col F: Saldo mensual
        c_sm = ws_proy.cell(row=r, column=6, value=f"=B{r}-C{r}-D{r}-E{r}")
        # Col G: Saldo acumulado
        c_sa = ws_proy.cell(row=r, column=7, value=f"=$C$4+SUM($F$13:F{r})")

        for col_i, cell in enumerate([c_mes, c_ing, c_fij, c_var, c_ext, c_sm, c_sa, c_base], start=1):
            cell.font = font_bold if col_i in (1, 7) else font_body
            cell.border = border_cell
            if col_i == 1:
                cell.fill = fill_calc
                cell.alignment = al_center
                cell.number_format = FMT_MONTH
            elif col_i in (2, 3, 4, 5):
                cell.fill = fill_est
                cell.alignment = al_right
                cell.number_format = FMT_ARS
            elif col_i in (6, 7):
                cell.fill = fill_white
                cell.alignment = al_right
                cell.number_format = FMT_ARS
            else:
                cell.fill = fill_blue
                cell.font = font_blue
                cell.alignment = al_center
        ws_proy.row_dimensions[r].height = 20

    # Total Row 25
    ws_proy["A25"] = "TOTAL 12M"
    ws_proy["B25"] = "=SUM(B13:B24)"
    ws_proy["C25"] = "=SUM(C13:C24)"
    ws_proy["D25"] = "=SUM(D13:D24)"
    ws_proy["E25"] = "=SUM(E13:E24)"
    ws_proy["F25"] = "=SUM(F13:F24)"
    ws_proy["G25"] = "=G24"
    ws_proy["H25"] = "Final"
    for col_i in range(1, 9):
        c = ws_proy.cell(row=25, column=col_i)
        c.font, c.fill, c.border = font_bold, fill_sub, border_total
        c.alignment = al_center if col_i in (1, 8) else al_right
        if 2 <= col_i <= 7:
            c.number_format = FMT_ARS
    ws_proy.row_dimensions[25].height = 22

    # Conditional formatting on PROYECCIÓN
    # Negative accumulated balance -> red highlight
    ws_proy.conditional_formatting.add(
        "G13:G24",
        CellIsRule(operator="lessThan", formula=["0"], fill=fill_red, font=font_red_bold)
    )
    ws_proy.conditional_formatting.add(
        "A13:F24",
        FormulaRule(formula=["$G13<0"], fill=fill_red, font=font_red_bold)
    )
    # Real vs Estimado visual distinction
    ws_proy.conditional_formatting.add(
        "H13:H24",
        FormulaRule(formula=['$H13="Real"'], fill=fill_green, font=font_green_bold)
    )
    ws_proy.conditional_formatting.add(
        "B13:E24",
        FormulaRule(formula=['$H13="Real"'], fill=fill_real, font=font_green)
    )

    # Extraordinary Expenses Area (Rows 27-34)
    style_banner(ws_proy, "A27:H27", "GASTOS EXTRAORDINARIOS PLANIFICADOS (CARGA MANUAL)", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Fecha / Mes", "Importe (ARS)", "Descripción"], start=1):
        c = ws_proy.cell(row=28, column=col, value=hdr)
        c.font, c.fill, c.alignment, c.border = font_hdr, fill_navy, al_center, border_cell
    ws_proy.merge_cells("D28:H28")
    ws_proy["D28"] = "Instrucción: cargá cualquier fecha del mes (ej. 01/03/2027) e importe positivo."
    ws_proy["D28"].font, ws_proy["D28"].fill, ws_proy["D28"].alignment = font_note, fill_amber, al_left_wrap
    ws_proy.row_dimensions[28].height = 22

    for idx in range(6):
        r = 29 + idx
        c_f = ws_proy.cell(row=r, column=1)
        c_m = ws_proy.cell(row=r, column=2)
        c_d = ws_proy.cell(row=r, column=3)
        if idx == 0 and extra_projection_item is not None:
            c_f.value, c_m.value, c_d.value = extra_projection_item
        for col_i, cell in enumerate([c_f, c_m, c_d], start=1):
            cell.font, cell.fill, cell.border = font_input, fill_input, border_cell
            cell.alignment = al_center if col_i == 1 else (al_right if col_i == 2 else al_left)
        c_f.number_format = FMT_DATE
        c_m.number_format = FMT_ARS
        ws_proy.row_dimensions[r].height = 20

    dv_ext_f = DataValidation(
        type="date", operator="between", formula1="2020-01-01", formula2="2040-12-31", allow_blank=True
    )
    ws_proy.add_data_validation(dv_ext_f)
    dv_ext_f.add("A29:A34")

    dv_ext_m = DataValidation(
        type="decimal", operator="greaterThanOrEqual", formula1="0", allow_blank=True
    )
    ws_proy.add_data_validation(dv_ext_m)
    dv_ext_m.add("B29:B34")

    # Helper Table: Recent Complete Months of Variable Expenses (Rows 36-43)
    style_banner(ws_proy, "A36:D36", "HISTORIAL RECIENTE G. VARIABLES (6 MESES COMPLETOS)", fill=fill_slate, font=font_sec, height=22)
    for col, hdr in enumerate(["Mes completo", "Cant. mov.", "Total variable", "Orden con datos"], start=1):
        c = ws_proy.cell(row=37, column=col, value=hdr)
        c.font, c.fill, c.alignment, c.border = font_hdr, fill_navy, al_center, border_cell
    ws_proy.row_dimensions[37].height = 22

    for i in range(1, 7):
        r = 37 + i
        c1 = ws_proy.cell(row=r, column=1, value=f"=EDATE($C$9,-{i})")
        c2 = ws_proy.cell(
            row=r, column=2,
            value=f'=COUNTIFS(MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$G$2:$G$5000,"Variable",MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0))'
        )
        c3 = ws_proy.cell(
            row=r, column=3,
            value=f'=SUMIFS(MOVIMIENTOS!$F$2:$F$5000,MOVIMIENTOS!$B$2:$B$5000,"Gasto",MOVIMIENTOS!$G$2:$G$5000,"Variable",MOVIMIENTOS!$A$2:$A$5000,">="&A{r},MOVIMIENTOS!$A$2:$A$5000,"<="&EOMONTH(A{r},0))'
        )
        c4 = ws_proy.cell(row=r, column=4, value=f'=IF(B{r}>0,COUNTIF($B$38:B{r},">0"),0)')
        for col_i, cell in enumerate([c1, c2, c3, c4], start=1):
            cell.font, cell.fill, cell.border = font_body, fill_calc, border_cell
            cell.alignment = al_center if col_i in (1, 2, 4) else al_right
        c1.number_format = FMT_MONTH
        c2.number_format = FMT_INT
        c3.number_format = FMT_ARS
        c4.number_format = FMT_INT
        ws_proy.row_dimensions[r].height = 19

    proy_widths = {"A": 15, "B": 17, "C": 17, "D": 17, "E": 17, "F": 17, "G": 18, "H": 12}
    for col_l, w in proy_widths.items():
        ws_proy.column_dimensions[col_l].width = w

    # Page setup for clean printing/PDF if needed
    for ws in [ws_mov, ws_res, ws_proy, ws_cfg]:
        ws.page_setup.orientation = ws.ORIENTATION_PORTRAIT
        ws.page_setup.fitToWidth = 1
        ws.page_setup.fitToHeight = 0

    wb.save(output_path)
    print(f"Saved: {output_path}")


if __name__ == "__main__":
    build_workbook()
