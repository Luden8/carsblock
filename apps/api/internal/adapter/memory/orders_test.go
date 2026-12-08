package memory_test

import (
	"testing"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/adapter/repotest"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
)

func TestOrdersContract(t *testing.T) {
	repotest.Run(t, func(*testing.T) orders.Repository { return memory.NewOrders() })
}

func TestAccountsContract(t *testing.T) {
	repotest.RunAccounts(t, func(*testing.T) accounts.Store { return memory.NewAccounts() })
}

func TestBudgetsContract(t *testing.T) {
	repotest.RunBudgets(t, func(*testing.T) budgets.Repository { return memory.NewBudgets() })
}
