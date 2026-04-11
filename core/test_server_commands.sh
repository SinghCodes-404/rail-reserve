#!/bin/bash
# Test script for C++ Railway Engine in --server JSON mode

echo "=== Testing Railway Engine JSON Server Mode ==="
echo ""
echo "Testing BOOK command:"
echo '{"action": "BOOK", "name": "Rahul Sharma", "age": 28, "gender": "M", "preference": "LOWER"}'
echo ""
echo "Testing CANCEL command:"
echo '{"action": "CANCEL", "pnr": "123456"}'
echo ""
echo "Testing STATUS command:"
echo '{"action": "STATUS", "pnr": "123456"}'
echo ""
echo "Testing CHART command:"
echo '{"action": "CHART"}'
echo ""
echo "Testing SUMMARY command:"
echo '{"action": "SUMMARY"}'
echo ""
echo "Testing EXIT command:"
echo '{"action": "EXIT"}'
