const test = require("node:test");
const assert = require("node:assert/strict");
const { validateRegistration } = require("./registration");

test("accepts valid registration details after trimming", function() {
    const result = validateRegistration({
        name: "  Alex Student ",
        email: " alex@example.com ",
        grade: " Grade 11 ",
        strand: " STEM "
    });

    assert.deepEqual(result, {
        value: {
            name: "Alex Student",
            email: "alex@example.com",
            grade: "Grade 11",
            strand: "STEM"
        }
    });
});

test("rejects malformed or oversized registration details", function() {
    assert.equal(
        validateRegistration({
            name: "Alex Student",
            email: "not-an-email",
            grade: "Grade 11",
            strand: "STEM"
        }).error,
        "Please provide valid registration details."
    );

    assert.equal(
        validateRegistration({
            name: "x".repeat(121),
            email: "alex@example.com",
            grade: "Grade 11",
            strand: "STEM"
        }).error,
        "Please provide valid registration details."
    );
});
