interface WorkflowStepsProps {
  currentStep: "recording" | "transcribing" | "generating" | "completed";
}

export default function WorkflowSteps({ currentStep }: WorkflowStepsProps) {
  const steps = [
    { id: "recording", name: "Record", number: 1 },
    { id: "transcribing", name: "Transcribe", number: 2 },
    { id: "generating", name: "Generate", number: 3 },
    { id: "completed", name: "Export", number: 4 },
  ];

  const getStepStatus = (stepId: string) => {
    const stepIndex = steps.findIndex(s => s.id === stepId);
    const currentIndex = steps.findIndex(s => s.id === currentStep);
    
    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "current";
    return "upcoming";
  };

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-8">
          {steps.map((step, index) => {
            const status = getStepStatus(step.id);
            return (
              <div key={step.id} className="flex items-center">
                <div className="flex items-center space-x-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                      status === "completed"
                        ? "bg-medical-green text-white"
                        : status === "current"
                        ? "bg-medical-blue text-white"
                        : "bg-gray-300 text-gray-500"
                    }`}
                  >
                    {step.number}
                  </div>
                  <span
                    className={`font-medium ${
                      status === "completed"
                        ? "text-medical-green"
                        : status === "current"
                        ? "text-medical-blue"
                        : "text-gray-500"
                    }`}
                  >
                    {step.name}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`w-16 h-0.5 ml-8 ${
                      status === "completed" ? "bg-medical-green" : "bg-gray-300"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
