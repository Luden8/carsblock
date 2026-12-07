package memory_test

import (
	"testing"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/adapter/repotest"
	"github.com/carsblock/api/internal/usecase/orders"
)

func TestOrdersContract(t *testing.T) {
	repotest.Run(t, func(*testing.T) orders.Repository { return memory.NewOrders() })
}
