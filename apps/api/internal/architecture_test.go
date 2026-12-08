package internal_test

import (
	"go/parser"
	"go/token"
	"io/fs"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
)

const module = "github.com/carsblock/api/internal/"

// Зависимости направлены внутрь: adapter → usecase → domain.
func TestDependencyRule(t *testing.T) {
	allowed := map[string][]string{
		"domain":  {"domain"},
		"usecase": {"domain", "usecase"},
	}
	err := filepath.WalkDir(".", func(path string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() || !strings.HasSuffix(path, ".go") || strings.HasSuffix(path, "_test.go") {
			return err
		}
		layer, _, _ := strings.Cut(filepath.ToSlash(path), "/")
		inner, checked := allowed[layer]
		if !checked {
			return nil
		}
		file, err := parser.ParseFile(token.NewFileSet(), path, nil, parser.ImportsOnly)
		if err != nil {
			return err
		}
		for _, spec := range file.Imports {
			target, _ := strconv.Unquote(spec.Path.Value)
			if rest, ok := strings.CutPrefix(target, module); ok {
				to, _, _ := strings.Cut(rest, "/")
				if !contains(inner, to) {
					t.Errorf("%s: layer %q must not import %q", path, layer, to)
				}
			}
			if target == "net/http" || strings.HasPrefix(target, "database/") || strings.Contains(target, "pgx") {
				t.Errorf("%s: layer %q must not know about %q", path, layer, target)
			}
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
}

func contains(list []string, value string) bool {
	for _, item := range list {
		if item == value {
			return true
		}
	}
	return false
}
