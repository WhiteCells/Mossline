package input

import (
	"testing"
	"time"
)

func TestParseDateAndIDs(t *testing.T) {
	value := "2026-09-01T12:30"
	parsed, err := Date(&value, time.UTC)
	if err != nil || parsed.Location() != time.UTC {
		t.Fatalf("Date() = %v, %v", parsed, err)
	}
	shanghai, err := time.LoadLocation("Asia/Shanghai")
	if err != nil {
		t.Fatal(err)
	}
	parsed, err = Date(&value, shanghai)
	if err != nil || parsed.Location() != shanghai || parsed.Hour() != 12 {
		t.Fatalf("Date() in Asia/Shanghai = %v, %v", parsed, err)
	}
	ids, err := IDs([]any{"1", float64(2), "1"})
	if err != nil || len(ids) != 2 || ids[0] != 1 || ids[1] != 2 {
		t.Fatalf("IDs() = %v, %v", ids, err)
	}
	if _, err := IDs([]any{"bad"}); err == nil {
		t.Fatal("IDs accepted invalid ID")
	}
}
