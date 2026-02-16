FROM eclipse-temurin:17-jre-jammy

# Install git and curl
RUN apt-get update && apt-get install -y git curl unzip && rm -rf /var/lib/apt/lists/*

# Download RefactoringMiner
WORKDIR /app
RUN curl -L https://github.com/tsantalis/RefactoringMiner/releases/download/3.0.9/RefactoringMiner-3.0.9.zip -o rm.zip && \
    unzip rm.zip && \
    rm rm.zip && \
    chmod +x RefactoringMiner-3.0.9/bin/RefactoringMiner

ENV PATH="/app/RefactoringMiner-3.0.9/bin:${PATH}"

WORKDIR /repos

# Keep container running
CMD ["tail", "-f", "/dev/null"]
