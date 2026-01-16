using UnityEngine;

[RequireComponent(typeof(Rigidbody))]
public class AntiGravity : MonoBehaviour
{
    [Tooltip("Strength of the upward force (N).")]
    public float liftForce = 9.81f;

    [Tooltip("If true, force is applied continuously. If false, applies only while 'active'.")]
    public bool continuous = true;

    [Tooltip("Multiplier for damping to stabilize motion.")]
    public float damping = 0.1f;

    private Rigidbody rb;
    private bool active = true;

    void Awake()
    {
        rb = GetComponent<Rigidbody>();
        // Optionally disable built-in gravity if you want full control
        // rb.useGravity = false;
    }

    void FixedUpdate()
    {
        if (!active) return;

        // Compute upward force to counteract gravity plus extra lift
        Vector3 gravity = Physics.gravity * rb.mass;
        Vector3 lift = -gravity + Vector3.up * liftForce * rb.mass;

        // Apply lift force at center of mass
        rb.AddForce(lift, ForceMode.Force);

        // Optional damping to reduce jitter and oscillation
        Vector3 vel = rb.velocity;
        Vector3 damp = -vel * damping;
        rb.AddForce(damp, ForceMode.Acceleration);

        if (!continuous)
        {
            active = false;
        }
    }

    // Public API to toggle antigravity
    public void SetActive(bool on)
    {
        active = on;
    }

    public void SetLift(float newLift)
    {
        liftForce = newLift;
    }
}
