package httpapi_test

import (
	"strings"
	"testing"
)

const dubaiToBishkek = `{"clientName":"ИП","vehicle":"Toyota Camry","origin":"Дубай","destination":"Бишкек","originPlaceId":"292223","destinationPlaceId":"1528675","price":{"amountMinor":300000,"currency":"USD"}}`

func TestBudgetForecast(t *testing.T) {
	w := newWorld(t)
	tariff := `{"from":"AE","to":"KG","lines":[{"kind":"freight","title":"Автовоз","amount":{"amountMinor":100000,"currency":"USD"},"byClient":false}]}`
	if code, got := w.call("owner", "POST", "/api/v1/tariffs", tariff); code != 204 {
		t.Fatalf("tariff: %d %v", code, got)
	}
	_, settings := w.call("owner", "GET", "/api/v1/tariffs", "")
	if len(settings["items"].([]any)) != 1 || settings["defaultRates"] != true || settings["rates"].(map[string]any)["USD"] != 87.45 {
		t.Errorf("settings: %v", settings)
	}
	_, created := w.call("logist", "POST", "/api/v1/orders", dubaiToBishkek)
	path := "/api/v1/orders/" + created["id"].(string) + "/budget"

	code, fresh := w.call("logist", "GET", path, "")
	forecast := fresh["forecast"].(map[string]any)
	if code != 200 || fresh["saved"] != false || len(fresh["lines"].([]any)) != 1 ||
		forecast["margin"].(map[string]any)["amountMinor"] != float64(200000) ||
		forecast["duty"].(map[string]any)["status"] != "unavailable" || fresh["route"].(map[string]any)["from"] != "AE" {
		t.Fatalf("fresh: %d %v", code, fresh)
	}

	plan := `{"vehicle":{"value":{"amountMinor":2000000,"currency":"USD"},"engineCc":2500,"year":2018},"lines":[],"dutyByUs":false}`
	code, saved := w.call("logist", "POST", path, plan)
	duty := saved["forecast"].(map[string]any)["duty"].(map[string]any)
	if code != 200 || saved["saved"] != true || duty["status"] != "calculated" ||
		duty["amount"].(map[string]any)["amountMinor"] != float64(1250000) || duty["rule"].(map[string]any)["centsPerCc"] != float64(500) {
		t.Fatalf("saved: %d %v", code, saved)
	}

	code, bad := w.call("logist", "POST", path, strings.Replace(plan, `"lines":[]`, `"lines":[{"kind":"bribe","title":"x","amount":{"amountMinor":1,"currency":"USD"}}]`, 1))
	if code != 422 || bad["fields"].(map[string]any)["lines"] != "invalid" {
		t.Errorf("unknown kind: %d %v", code, bad)
	}
	for _, method := range []string{"GET", "POST"} {
		body := ""
		if method == "POST" {
			body = plan
		}
		if code, _ := w.call("alien", method, path, body); code != 404 {
			t.Errorf("alien %s: %d", method, code)
		}
	}
	if _, theirs := w.call("alien", "GET", "/api/v1/tariffs", ""); len(theirs["items"].([]any)) != 0 {
		t.Errorf("tariffs leaked: %v", theirs)
	}
}

func TestPlannerComparesVariants(t *testing.T) {
	w := newWorld(t)
	variant := func(name, amount, days string) string {
		return `{"from":"AE","to":"KG","name":"` + name + `","lines":[{"kind":"freight","title":"x","mode":"truck","country":"IR","days":` + days +
			`,"amount":{"amountMinor":` + amount + `,"currency":"USD"},"byClient":false}]}`
	}
	for _, body := range []string{variant("Долгий", "100000", "20"), variant("Быстрый", "150000", "9")} {
		if code, got := w.call("owner", "POST", "/api/v1/tariffs", body); code != 204 {
			t.Fatalf("%d %v", code, got)
		}
	}
	code, planned := w.call("logist", "GET", "/api/v1/planner?from=AE&to=KG&amountMinor=300000&currency=USD", "")
	items := planned["items"].([]any)
	first, second := items[0].(map[string]any), items[1].(map[string]any)
	if code != 200 || first["name"] != "Долгий" || first["cheapest"] != true || second["fastest"] != true ||
		second["margin"].(map[string]any)["amountMinor"] != float64(150000) {
		t.Fatalf("%d %v", code, planned)
	}
	_, unpriced := w.call("logist", "GET", "/api/v1/planner?from=AE&to=KG", "")
	if _, has := unpriced["items"].([]any)[0].(map[string]any)["margin"]; has {
		t.Error("margin without a price")
	}
	for _, bad := range []string{"&amountMinor=-1", "&amountMinor=abc", "&currency=BTC"} {
		if code, _ := w.call("logist", "GET", "/api/v1/planner?from=AE&to=KG"+bad, ""); code != 422 {
			t.Errorf("%s: %d", bad, code)
		}
	}
	_, created := w.call("logist", "POST", "/api/v1/orders", dubaiToBishkek)
	_, view := w.call("logist", "GET", "/api/v1/orders/"+created["id"].(string)+"/budget", "")
	options := view["options"].([]any)
	if len(options) != 2 || options[0].(map[string]any)["selected"] != true || options[1].(map[string]any)["selected"] != false {
		t.Errorf("options: %v", view["options"])
	}
}
