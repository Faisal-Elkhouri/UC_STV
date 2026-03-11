FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

# Install Python 3, pip, and wxPython directly from Ubuntu's apt repos (no compilation)
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    python3-venv \
    python3-wxgtk4.0 \
    && rm -rf /var/lib/apt/lists/*

# Create a venv that can see the system-installed wxPython
RUN python3 -m venv /opt/venv --system-site-packages
ENV PATH="/opt/venv/bin:$PATH"

# Install remaining deps into the venv
RUN pip install --no-cache-dir \
    jsonschema==2.5.1 \
    terminaltables==2.1.0

WORKDIR /app
COPY . /app

CMD ["python3", "ElectionApplication.py"]
