package httpapi_test

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/carsblock/api/internal/adapter/geonames"
	"github.com/carsblock/api/internal/adapter/httpapi"
	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/carsblock/api/internal/usecase/places"
)

const (
	tenantA = "00000000-0000-4000-8000-00000000000a"
	tenantB = "00000000-0000-4000-8000-00000000000b"
	valid   = `{"clientName":"ИП Асанов","vehicle":"Lexus","origin":"Алматы","destination":"Ош","price":{"amountMinor":100,"currency":"KGS"}}`
)

func server(tenants httpapi.TenantResolver) http.Handler {
	index, err := geonames.Load()
	if err != nil {
		panic(err)
	}
	return httpapi.NewRouter(orders.NewService(memory.NewOrders()), places.NewService(index), tenants, nil)
}

func call(h http.Handler, method, path, tenant, body string) (int, map[string]any) {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if tenant != "" {
		req.Header.Set("X-Tenant-ID", tenant)
	}
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	var decoded map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &decoded)
	return rec.Code, decoded
}

func TestCreateAndRead(t *testing.T) {
	h := server(httpapi.DevHeaderTenants{})

	code, created := call(h, "POST", "/api/v1/orders", tenantA, valid)
	if code != 201 || created["status"] != "new" {
		t.Fatalf("create: %d %v", code, created)
	}
	id := created["id"].(string)

	if code, _ := call(h, "GET", "/api/v1/orders/"+id, tenantA, ""); code != 200 {
		t.Errorf("get: %d", code)
	}
	if code, _ := call(h, "GET", "/api/v1/orders/"+id, tenantB, ""); code != 404 {
		t.Errorf("foreign get: %d", code)
	}
	_, list := call(h, "GET", "/api/v1/orders", tenantB, "")
	if items := list["items"].([]any); len(items) != 0 {
		t.Errorf("foreign list: %v", items)
	}
}

func TestErrors(t *testing.T) {
	h := server(httpapi.DevHeaderTenants{})
	_, created := call(h, "POST", "/api/v1/orders", tenantA, valid)
	status := "/api/v1/orders/" + created["id"].(string) + "/status"

	cases := []struct {
		name, method, path, body string
		want                     int
	}{
		{"validation", "POST", "/api/v1/orders", `{}`, 422},
		{"broken json", "POST", "/api/v1/orders", `{`, 400},
		{"huge body", "POST", "/api/v1/orders", `{"clientName":"` + strings.Repeat("a", 70_000) + `"}`, 413},
		{"forbidden transition", "POST", status, `{"status":"delivered"}`, 409},
		{"unknown status filter", "GET", "/api/v1/orders?status=lost", "", 400},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			code, body := call(h, tc.method, tc.path, tenantA, tc.body)
			if code != tc.want || body["code"] == "" {
				t.Errorf("got %d %v, want %d", code, body, tc.want)
			}
		})
	}
}

func TestTenantIsRequired(t *testing.T) {
	for name, tc := range map[string]struct {
		resolver httpapi.TenantResolver
		tenant   string
	}{
		"no header":                     {httpapi.DevHeaderTenants{}, ""},
		"not a uuid":                    {httpapi.DevHeaderTenants{}, "1 OR 1=1"},
		"header outside dev is ignored": {httpapi.DenyAll{}, tenantA},
	} {
		t.Run(name, func(t *testing.T) {
			if code, _ := call(server(tc.resolver), "GET", "/api/v1/orders", tc.tenant, ""); code != 401 {
				t.Errorf("got %d", code)
			}
		})
	}
}

func TestPlaces(t *testing.T) {
	h := server(httpapi.DevHeaderTenants{})
	code, body := call(h, "GET", "/api/v1/places?q=%D0%B1%D0%B8%D1%88%D0%BA", tenantA, "")
	items, _ := body["items"].([]any)
	if code != 200 || len(items) == 0 || items[0].(map[string]any)["name"] != "Бишкек" {
		t.Fatalf("%d %v", code, body)
	}
	if code, _ := call(h, "GET", "/api/v1/places?q=osh", "", ""); code != 401 {
		t.Errorf("anonymous search: %d", code)
	}
}

func TestOrderKeepsPlaceIDs(t *testing.T) {
	h := server(httpapi.DevHeaderTenants{})
	body := strings.Replace(valid, `"origin"`, `"originPlaceId":"1528675","origin"`, 1)
	code, created := call(h, "POST", "/api/v1/orders", tenantA, body)
	if code != 201 || created["originPlaceId"] != "1528675" {
		t.Fatalf("%d %v", code, created)
	}
	bad := strings.Replace(valid, `"origin"`, `"originPlaceId":"drop table","origin"`, 1)
	if code, _ := call(h, "POST", "/api/v1/orders", tenantA, bad); code != 422 {
		t.Errorf("bad place id: %d", code)
	}
}
