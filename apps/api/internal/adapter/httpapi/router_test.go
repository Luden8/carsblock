package httpapi_test

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/carsblock/api/internal/adapter/geonames"
	"github.com/carsblock/api/internal/adapter/httpapi"
	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/carsblock/api/internal/usecase/places"
)

const valid = `{"clientName":"ИП Асанов","vehicle":"Lexus","origin":"Алматы","destination":"Ош","price":{"amountMinor":100,"currency":"KGS"}}`

type plainHasher struct{}

func (plainHasher) Hash(p string) (string, error) { return "h:" + p, nil }
func (plainHasher) Verify(hash, p string) bool    { return hash == "h:"+p }

// world is one API with two companies and a session for every role.
type world struct {
	t        *testing.T
	h        http.Handler
	token    map[string]string // owner, logist, driver, driver2, alien
	driverID string
}

func newWorld(t *testing.T) *world {
	t.Helper()
	index, err := geonames.Load()
	if err != nil {
		t.Fatal(err)
	}
	ctx := context.Background()
	people := accounts.NewService(memory.NewAccounts(), plainHasher{}, time.Now)
	transport, cities := orders.NewService(memory.NewOrders(), people), places.NewService(index)
	services := httpapi.Services{
		Accounts: people,
		Orders:   transport,
		Places:   cities,
		Budgets:  budgets.NewService(memory.NewBudgets(), transport, cities, func() time.Time { return time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC) }),
	}
	w := &world{t: t, h: httpapi.NewRouter(services, nil), token: map[string]string{}}

	accept := func(name, invite string) access.Actor {
		session, err := people.AcceptInvite(ctx, invite, "password-1")
		if err != nil {
			t.Fatal(err)
		}
		w.token[name] = session
		me, _ := people.Authenticate(ctx, session)
		return me.Actor
	}
	_, invite, _ := people.CreateCompany(ctx, "Демо", "Владелец", "owner@demo.test")
	owner := accept("owner", invite)
	for name, role := range map[string]access.Role{"logist": access.Logist, "driver": access.Driver, "driver2": access.Driver} {
		_, invite, err := people.Invite(ctx, owner, name, name+"@demo.test", role)
		if err != nil {
			t.Fatal(err)
		}
		actor := accept(name, invite)
		if name == "driver" {
			w.driverID = actor.UserID
		}
	}
	_, invite, _ = people.CreateCompany(ctx, "Чужие", "Чужой", "alien@demo.test")
	accept("alien", invite)
	return w
}

func (w *world) call(who, method, path, body string) (int, map[string]any) {
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	if token := w.token[who]; token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	rec := httptest.NewRecorder()
	w.h.ServeHTTP(rec, req)
	var decoded map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &decoded)
	return rec.Code, decoded
}

func (w *world) newOrder() string {
	code, created := w.call("logist", "POST", "/api/v1/orders", valid)
	if code != 201 {
		w.t.Fatalf("create: %d %v", code, created)
	}
	return created["id"].(string)
}

// Кто какой запрос может выполнить. Строка на каждый защищённый маршрут.
func TestRouteAccessMatrix(t *testing.T) {
	who := []string{"anonymous", "driver", "logist", "owner"}
	routes := []struct {
		method, path, body string
		want               [4]int
	}{
		{"GET", "/api/v1/auth/me", "", [4]int{401, 200, 200, 200}},
		{"GET", "/api/v1/places?q=osh", "", [4]int{401, 200, 200, 200}},
		{"GET", "/api/v1/orders", "", [4]int{401, 200, 200, 200}},
		{"POST", "/api/v1/orders", valid, [4]int{401, 403, 201, 201}},
		{"GET", "/api/v1/drivers", "", [4]int{401, 403, 200, 200}},
		{"GET", "/api/v1/members", "", [4]int{401, 403, 403, 200}},
		{"GET", "/api/v1/roles", "", [4]int{401, 403, 403, 200}},
		{"POST", "/api/v1/roles/driver", `{"permissions":[]}`, [4]int{401, 403, 403, 200}},
		{"GET", "/api/v1/orders/{order}/budget", "", [4]int{401, 403, 200, 200}},
		{"POST", "/api/v1/orders/{order}/budget", `{"vehicle":{},"lines":[],"dutyByUs":false}`, [4]int{401, 403, 200, 200}},
		{"GET", "/api/v1/planner?from=AE&to=KG", "", [4]int{401, 403, 200, 200}},
		{"GET", "/api/v1/tariffs", "", [4]int{401, 403, 403, 200}},
		{"POST", "/api/v1/tariffs", `{"from":"AE","to":"KG","lines":[]}`, [4]int{401, 403, 403, 204}},
		{"POST", "/api/v1/rates", `{"rates":{"KGS":1,"USD":90,"EUR":100,"KZT":0.2,"RUB":1.1,"AED":24}}`, [4]int{401, 403, 403, 204}},
		{"GET", "/api/v1/dashboard", "", [4]int{401, 200, 200, 200}},
		{"POST", "/api/v1/dashboard", `{"widgets":["map"]}`, [4]int{401, 204, 204, 204}},
		{"POST", "/api/v1/members", `{"name":"N","login":"new-%s@demo.test","role":"driver"}`, [4]int{401, 403, 403, 201}},
	}
	w := newWorld(t)
	order := w.newOrder()
	for _, r := range routes {
		r.path = strings.ReplaceAll(r.path, "{order}", order)
		for i, name := range who {
			body := strings.ReplaceAll(r.body, "%s", name)
			if code, response := w.call(name, r.method, r.path, body); code != r.want[i] {
				t.Errorf("%s %s as %s: got %d %v, want %d", r.method, r.path, name, code, response, r.want[i])
			}
		}
	}
}

func TestOldTenantHeaderGivesNothing(t *testing.T) {
	w := newWorld(t)
	req := httptest.NewRequest("GET", "/api/v1/orders", nil)
	req.Header.Set("X-Tenant-ID", "00000000-0000-4000-8000-000000000001")
	rec := httptest.NewRecorder()
	w.h.ServeHTTP(rec, req)
	if rec.Code != 401 {
		t.Errorf("got %d", rec.Code)
	}
}

func TestDriverViewHasNoPriceAndOnlyOwnOrders(t *testing.T) {
	w := newWorld(t)
	id := w.newOrder()
	w.newOrder()
	assign := `{"driverId":"` + w.driverID + `"}`
	code, assigned := w.call("logist", "POST", "/api/v1/orders/"+id+"/driver", assign)
	if code != 200 || assigned["status"] != "assigned" || assigned["price"] == nil || assigned["canAssignDriver"] != true {
		t.Fatalf("assign: %d %v", code, assigned)
	}

	_, list := w.call("driver", "GET", "/api/v1/orders", "")
	items := list["items"].([]any)
	if len(items) != 1 {
		t.Fatalf("driver sees %d orders", len(items))
	}
	mine := items[0].(map[string]any)
	if _, leaked := mine["price"]; leaked || mine["canAssignDriver"] != false {
		t.Errorf("driver view: %v", mine)
	}
	if got := mine["allowedTransitions"].([]any); len(got) != 1 || got[0] != "in_transit" {
		t.Errorf("transitions: %v", got)
	}
	_, one := w.call("driver", "GET", "/api/v1/orders/"+id, "")
	if _, leaked := one["price"]; leaked {
		t.Error("price leaked in details")
	}
	// Пока заявка назначена, отмена возможна, но не для водителя.
	for path, body := range map[string]string{"/status": `{"status":"cancelled"}`, "/driver": assign} {
		if code, _ := w.call("driver", "POST", "/api/v1/orders/"+id+path, body); code != 403 {
			t.Errorf("driver %s: %d", path, code)
		}
	}
	code, changed := w.call("driver", "POST", "/api/v1/orders/"+id+"/status", `{"status":"in_transit"}`)
	if _, leaked := changed["price"]; code != 200 || leaked {
		t.Errorf("status: %d %v", code, changed)
	}
	for _, other := range []string{"driver2", "alien"} {
		if code, _ := w.call(other, "GET", "/api/v1/orders/"+id, ""); code != 404 {
			t.Errorf("%s reads: %d", other, code)
		}
	}
}

func TestLoginLogoutAndInvite(t *testing.T) {
	w := newWorld(t)
	code, body := w.call("", "POST", "/api/v1/auth/login", `{"login":"logist@demo.test","password":"password-1"}`)
	if code != 200 || body["token"] == "" {
		t.Fatalf("login: %d %v", code, body)
	}
	code, wrong := w.call("", "POST", "/api/v1/auth/login", `{"login":"logist@demo.test","password":"password-2"}`)
	if code != 401 || wrong["code"] != "bad_credentials" {
		t.Errorf("wrong password: %d %v", code, wrong)
	}

	w.token["fresh"] = body["token"].(string)
	code, me := w.call("fresh", "GET", "/api/v1/auth/me", "")
	if code != 200 || me["role"] != "logist" || len(me["permissions"].([]any)) != 7 {
		t.Errorf("me: %d %v", code, me)
	}
	if code, _ := w.call("fresh", "POST", "/api/v1/auth/logout", ""); code != 204 {
		t.Errorf("logout: %d", code)
	}
	if code, _ := w.call("fresh", "GET", "/api/v1/auth/me", ""); code != 401 {
		t.Errorf("after logout: %d", code)
	}

	code, invited := w.call("owner", "POST", "/api/v1/members", `{"name":"Эрлан","login":"+996 555 111 222","role":"driver"}`)
	token, _ := invited["inviteToken"].(string)
	if code != 201 || token == "" {
		t.Fatalf("invite: %d %v", code, invited)
	}
	code, weak := w.call("", "POST", "/api/v1/auth/invite", `{"token":"`+token+`","password":"123"}`)
	if code != 422 || weak["fields"].(map[string]any)["password"] != "invalid" {
		t.Errorf("weak: %d %v", code, weak)
	}
	if code, _ := w.call("", "POST", "/api/v1/auth/invite", `{"token":"`+token+`","password":"driver-pass"}`); code != 200 {
		t.Errorf("accept: %d", code)
	}
	code, used := w.call("", "POST", "/api/v1/auth/invite", `{"token":"`+token+`","password":"driver-pass"}`)
	if code != 410 || used["code"] != "invite_invalid" {
		t.Errorf("reuse: %d %v", code, used)
	}
}

func TestErrors(t *testing.T) {
	w := newWorld(t)
	status := "/api/v1/orders/" + w.newOrder() + "/status"
	cases := []struct {
		name, method, path, body string
		want                     int
	}{
		{"validation", "POST", "/api/v1/orders", `{}`, 422},
		{"broken json", "POST", "/api/v1/orders", `{`, 400},
		{"huge body", "POST", "/api/v1/orders", `{"clientName":"` + strings.Repeat("a", 70_000) + `"}`, 413},
		{"forbidden transition", "POST", status, `{"status":"delivered"}`, 409},
		{"unknown status filter", "GET", "/api/v1/orders?status=lost", "", 400},
		{"bad place id", "POST", "/api/v1/orders", strings.Replace(valid, `"origin"`, `"originPlaceId":"x y","origin"`, 1), 422},
		{"taken login", "POST", "/api/v1/members", `{"name":"N","login":"alien@demo.test","role":"driver"}`, 422},
		{"unknown role", "POST", "/api/v1/members", `{"name":"N","login":"n@demo.test","role":"admin"}`, 403},
		{"unknown member", "POST", "/api/v1/members/nobody", `{"active":false}`, 404},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			code, body := w.call("owner", tc.method, tc.path, tc.body)
			if code != tc.want || body["code"] == "" {
				t.Errorf("got %d %v, want %d", code, body, tc.want)
			}
		})
	}
}

func TestPlacesFollowLanguage(t *testing.T) {
	w := newWorld(t)
	code, body := w.call("driver", "GET", "/api/v1/places?q=dubai&lang=en", "")
	items, _ := body["items"].([]any)
	if code != 200 || len(items) == 0 || items[0].(map[string]any)["name"] != "Dubai" {
		t.Errorf("%d %v", code, body)
	}
}

func TestPermissionSettingsChangeWhatTheAPIReturns(t *testing.T) {
	w := newWorld(t)
	id := w.newOrder()
	if code, _ := w.call("driver", "GET", "/api/v1/orders/"+id, ""); code != 404 {
		t.Fatalf("before: %d", code)
	}
	code, saved := w.call("owner", "POST", "/api/v1/roles/driver", `{"permissions":["orders:cancel"]}`)
	if code != 200 || len(saved["permissions"].([]any)) != 2 {
		t.Fatalf("save adds what is required: %d %v", code, saved)
	}
	code, order := w.call("driver", "GET", "/api/v1/orders/"+id, "")
	if code != 200 || order["price"] != nil || len(order["allowedTransitions"].([]any)) != 1 {
		t.Errorf("after: %d %v", code, order)
	}
	code, roles := w.call("owner", "GET", "/api/v1/roles", "")
	if code != 200 || len(roles["permissions"].([]any)) != 7 || len(roles["roles"].([]any)) != 3 {
		t.Errorf("roles: %d %v", code, roles)
	}
	// Другая компания живёт со своими настройками.
	_, alien := w.call("alien", "GET", "/api/v1/roles", "")
	driver := alien["roles"].([]any)[2].(map[string]any)
	if len(driver["permissions"].([]any)) != 0 {
		t.Errorf("leaked to another company: %v", driver)
	}
	for body, want := range map[string]int{`{"permissions":["members:manage"]}`: 422, `{"permissions":["all"]}`: 422} {
		if code, _ := w.call("owner", "POST", "/api/v1/roles/logist", body); code != want {
			t.Errorf("%s: %d", body, code)
		}
	}
	if code, _ := w.call("owner", "POST", "/api/v1/roles/owner", `{"permissions":[]}`); code != 403 {
		t.Errorf("owner role: %d", code)
	}
}

func TestDashboardLayoutIsPersonal(t *testing.T) {
	w := newWorld(t)
	if code, got := w.call("logist", "GET", "/api/v1/dashboard", ""); code != 200 || got["widgets"] != nil {
		t.Fatalf("default: %d %v", code, got)
	}
	if code, _ := w.call("logist", "POST", "/api/v1/dashboard", `{"widgets":["recent","map"]}`); code != 204 {
		t.Fatalf("save: %d", code)
	}
	_, mine := w.call("logist", "GET", "/api/v1/dashboard", "")
	_, theirs := w.call("owner", "GET", "/api/v1/dashboard", "")
	if len(mine["widgets"].([]any)) != 2 || theirs["widgets"] != nil {
		t.Errorf("%v %v", mine, theirs)
	}
	code, bad := w.call("logist", "POST", "/api/v1/dashboard", `{"widgets":["nope"]}`)
	if code != 422 || bad["code"] != "validation" {
		t.Errorf("unknown widget: %d %v", code, bad)
	}
}

func TestOrdersCarryMapPointsForKnownCities(t *testing.T) {
	w := newWorld(t)
	body := `{"clientName":"a","vehicle":"b","origin":"Алматы","destination":"деревня","originPlaceId":"1526384","price":{"amountMinor":1,"currency":"KGS"}}`
	code, created := w.call("logist", "POST", "/api/v1/orders", body)
	if code != 201 {
		t.Fatalf("%d %v", code, created)
	}
	point, ok := created["originPoint"].(map[string]any)
	if !ok || point["lat"].(float64) < 43 || point["lat"].(float64) > 44 {
		t.Errorf("origin: %v", created["originPoint"])
	}
	if created["destinationPoint"] != nil {
		t.Errorf("a city typed by hand has no point: %v", created["destinationPoint"])
	}
}
