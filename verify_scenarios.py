import datetime
import os
import subprocess
import tempfile
from openpyxl import load_workbook
from build_plantilla import build_workbook

def recalc_and_read(xlsx_path):
    with tempfile.TemporaryDirectory() as tmpdir:
        subprocess.run(
            ["libreoffice", "--headless", "--convert-to", "xlsx", "--outdir", tmpdir, xlsx_path],
            check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE
        )
        out_file = os.path.join(tmpdir, os.path.basename(xlsx_path))
        wb = load_workbook(out_file, data_only=True)
        res = wb["RESUMEN MENSUAL"]
        proy = wb["PROYECCIÓN"]
        data = {
            "res_ingresos_B6": res["B6"].value,
            "res_gastos_B7": res["B7"].value,
            "res_saldo_B8": res["B8"].value,
            "res_transporte_C15": res["C15"].value,
            "res_transporte_pct_E15": res["E15"].value,
            "res_super_C13": res["C13"].value,
            "proy_var_prom_G5": proy["G5"].value,
            "proy_var_usado_G6": proy["G6"].value,
            "proy_rows": {
                r: {
                    "mes": str(proy[f"A{r}"].value)[:10],
                    "ext": proy[f"E{r}"].value,
                    "sm": proy[f"F{r}"].value,
                    "sa": proy[f"G{r}"].value,
                    "base": proy[f"H{r}"].value,
                }
                for r in range(13, 25)
            }
        }
        return data

with tempfile.TemporaryDirectory() as workdir:
    base_path = "/home/ubuntu/plantilla_finanzas_personales.xlsx"
    scen_a_path = os.path.join(workdir, "scen_a.xlsx")
    scen_b_path = os.path.join(workdir, "scen_b.xlsx")

    # Build Scenario A: +$45,000 Transporte in Nov 2026
    build_workbook(
        scen_a_path,
        extra_expense=(
            datetime.date(2026, 11, 25), "Gasto", "Transporte",
            "[PRUEBA] Carga SUBE y combustible", "Débito", 45000, "Variable"
        )
    )
    # Build Scenario B: +$500,000 extraordinary in Mar 2027
    build_workbook(
        scen_b_path,
        extra_projection_item=(datetime.date(2027, 3, 1), 500000, "[PRUEBA] Patente anual y seguro")
    )

    base = recalc_and_read(base_path)
    scen_a = recalc_and_read(scen_a_path)
    scen_b = recalc_and_read(scen_b_path)

    print("=== ESTADO BASE (ENTREGA) ===")
    print(f"RESUMEN MENSUAL!B6 (Ingresos Nov 2026): {base['res_ingresos_B6']:,.2f}")
    print(f"RESUMEN MENSUAL!B7 (Gastos Nov 2026):   {base['res_gastos_B7']:,.2f}")
    print(f"RESUMEN MENSUAL!B8 (Saldo Nov 2026):    {base['res_saldo_B8']:,.2f}")
    print(f"RESUMEN MENSUAL!C15 (Transporte):       {base['res_transporte_C15']:,.2f}")
    print(f"PROYECCIÓN!G5 (Prom. 3m variables):     {base['proy_var_prom_G5']:,.2f}")
    print(f"PROYECCIÓN!G16 (Saldo acum. Mar 2027):  {base['proy_rows'][16]['sa']:,.2f}")
    print(f"PROYECCIÓN!G24 (Saldo acum. Nov 2027):  {base['proy_rows'][24]['sa']:,.2f}")

    print("\n=== ESCENARIO A (+45.000 Gasto Transporte Nov 2026) ===")
    diff_g = scen_a["res_gastos_B7"] - base["res_gastos_B7"]
    diff_s = scen_a["res_saldo_B8"] - base["res_saldo_B8"]
    diff_t = scen_a["res_transporte_C15"] - base["res_transporte_C15"]
    print(f"B7 Gastos:     {base['res_gastos_B7']:,.2f} -> {scen_a['res_gastos_B7']:,.2f} (delta {diff_g:+,.2f})")
    print(f"B8 Saldo:      {base['res_saldo_B8']:,.2f} -> {scen_a['res_saldo_B8']:,.2f} (delta {diff_s:+,.2f})")
    print(f"C15 Transporte:{base['res_transporte_C15']:,.2f} -> {scen_a['res_transporte_C15']:,.2f} (delta {diff_t:+,.2f})")
    assert abs(diff_g - 45000) < 0.01
    assert abs(diff_s + 45000) < 0.01
    assert abs(diff_t - 45000) < 0.01
    print("ESCENARIO A: OK")

    print("\n=== ESCENARIO B (+500.000 Extraordinario Mar 2027, fila 16) ===")
    for r in range(13, 25):
        b_row = base["proy_rows"][r]
        s_row = scen_b["proy_rows"][r]
        d_ext = s_row["ext"] - b_row["ext"]
        d_sm = s_row["sm"] - b_row["sm"]
        d_sa = s_row["sa"] - b_row["sa"]
        if r < 16:
            assert abs(d_ext) < 0.01 and abs(d_sm) < 0.01 and abs(d_sa) < 0.01
        elif r == 16:
            assert abs(d_ext - 500000) < 0.01 and abs(d_sm + 500000) < 0.01 and abs(d_sa + 500000) < 0.01
        else:
            assert abs(d_ext) < 0.01 and abs(d_sm) < 0.01 and abs(d_sa + 500000) < 0.01
        print(f"Fila {r} ({b_row['mes']}): Ext {b_row['ext']:,.0f}->{s_row['ext']:,.0f} | SM {b_row['sm']:,.2f}->{s_row['sm']:,.2f} | SA {b_row['sa']:,.2f}->{s_row['sa']:,.2f} (dSA={d_sa:+,.2f})")
    print("ESCENARIO B: OK")
