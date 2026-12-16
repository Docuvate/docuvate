package httpadapter

import "testing"

func TestTenantGateBoundsPerTenantAndTotal(t *testing.T) {
	g := newTenantGate(3, 2)
	r1, ok1 := g.acquire("a")
	_, ok2 := g.acquire("a")
	_, ok3 := g.acquire("a")
	if !ok1 || !ok2 || ok3 {
		t.Fatalf("per-tenant limit: got %v %v %v", ok1, ok2, ok3)
	}
	_, okB := g.acquire("b")
	_, okC := g.acquire("c")
	if !okB || okC {
		t.Fatalf("total limit: got %v %v", okB, okC)
	}
	r1()
	r1() // releasing twice must not free a second slot
	if _, ok := g.acquire("c"); !ok {
		t.Fatal("slot not released")
	}
	if _, ok := g.acquire("d"); ok {
		t.Fatal("double release freed an extra slot")
	}
}
