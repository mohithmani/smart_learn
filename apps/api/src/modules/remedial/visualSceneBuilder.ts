import {
  visualSceneInstructionSchema,
  type VisualSceneInstruction,
  type VisualSceneType,
} from '@focusly/shared';

const SCENE_TEMPLATES: Record<VisualSceneType, VisualSceneInstruction> = {
  java_classes_objects: {
    sceneType: 'java_classes_objects',
    title: 'Java Classes & Objects (Blueprint -> Instances)',
    summary:
      'A Class is a reusable blueprint; Objects are independent instances created from that blueprint.',
    nodes: [
      {
        id: 'cls-student',
        label: 'class Student (Blueprint)',
        sublabel: 'Defines structure & behavior',
        kind: 'blueprint',
        color: '#5C3422',
        position: [0, 1.35, 0],
        properties: ['String name', 'int score'],
        methods: ['study()', 'getScore()'],
      },
      {
        id: 'obj-amina',
        label: 'Student amina = new Student()',
        sublabel: 'Instance #1',
        kind: 'instance',
        color: '#F4A972',
        position: [-1.85, -1.05, 0],
        properties: ['name = "Amina"', 'score = 92'],
        methods: ['study()', 'getScore()'],
      },
      {
        id: 'obj-rahul',
        label: 'Student rahul = new Student()',
        sublabel: 'Instance #2',
        kind: 'instance',
        color: '#DC8461',
        position: [1.85, -1.05, 0],
        properties: ['name = "Rahul"', 'score = 88'],
        methods: ['study()', 'getScore()'],
      },
    ],
    edges: [
      { from: 'cls-student', to: 'obj-amina', label: 'new()', animatedPacket: true },
      { from: 'cls-student', to: 'obj-rahul', label: 'new()', animatedPacket: true },
    ],
    stages: [
      {
        stageIndex: 0,
        label: 'Stage 1: The Class Blueprint',
        narration:
          'First, define the Student class blueprint with properties (name, score) and methods (study, getScore).',
        highlightIds: ['cls-student'],
      },
      {
        stageIndex: 1,
        label: 'Stage 2: Creating Object Instances',
        narration:
          'Next, `new Student()` stamps out independent objects in memory, each holding its own property values.',
        highlightIds: ['obj-amina', 'obj-rahul'],
      },
      {
        stageIndex: 2,
        label: 'Stage 3: Calling Methods on Objects',
        narration:
          'Each object can run its methods independently without overwriting the other object’s data.',
        highlightIds: ['cls-student', 'obj-amina', 'obj-rahul'],
      },
    ],
  },

  java_inheritance: {
    sceneType: 'java_inheritance',
    title: 'Java Inheritance (Parent -> Child Classes)',
    summary:
      'Child classes inherit fields and methods from a Parent class using `extends`, avoiding duplicate code.',
    nodes: [
      {
        id: 'parent-vehicle',
        label: 'class Vehicle (Parent)',
        sublabel: 'Shared base properties & methods',
        kind: 'parent',
        color: '#5C3422',
        position: [0, 1.35, 0],
        properties: ['int speed', 'String fuelType'],
        methods: ['startEngine()', 'move()'],
      },
      {
        id: 'child-car',
        label: 'class Car extends Vehicle',
        sublabel: 'Child Class #1',
        kind: 'child',
        color: '#F4A972',
        position: [-1.85, -1.05, 0],
        properties: ['int doors (own)', 'speed (inherited)'],
        methods: ['openTrunk()', 'startEngine() (inherited)'],
      },
      {
        id: 'child-bike',
        label: 'class Bike extends Vehicle',
        sublabel: 'Child Class #2',
        kind: 'child',
        color: '#DC8461',
        position: [1.85, -1.05, 0],
        properties: ['boolean hasCarrier (own)', 'speed (inherited)'],
        methods: ['ringBell()', 'startEngine() (inherited)'],
      },
    ],
    edges: [
      { from: 'parent-vehicle', to: 'child-car', label: 'extends', animatedPacket: true },
      { from: 'parent-vehicle', to: 'child-bike', label: 'extends', animatedPacket: true },
    ],
    stages: [
      {
        stageIndex: 0,
        label: 'Stage 1: Shared Parent Class',
        narration:
          'Vehicle holds common properties (speed, fuelType) and methods (startEngine, move) once.',
        highlightIds: ['parent-vehicle'],
      },
      {
        stageIndex: 1,
        label: 'Stage 2: Inheriting via `extends`',
        narration:
          'Car and Bike automatically receive startEngine() and speed from Vehicle through the animated inheritance link.',
        highlightIds: ['parent-vehicle', 'child-car', 'child-bike'],
      },
      {
        stageIndex: 2,
        label: 'Stage 3: Child Specialization',
        narration:
          'Each child adds its own specialized features like openTrunk() on Car or ringBell() on Bike.',
        highlightIds: ['child-car', 'child-bike'],
      },
    ],
  },

  java_polymorphism: {
    sceneType: 'java_polymorphism',
    title: 'Java Polymorphism (One Interface, Many Behaviors)',
    summary:
      'Calling the same method (`speak()` or `draw()`) on a common interface produces different behavior per object.',
    nodes: [
      {
        id: 'iface-notifier',
        label: 'interface Notifier { send(); }',
        sublabel: 'Common Contract',
        kind: 'interface',
        color: '#5C3422',
        position: [0, 1.35, 0],
        properties: [],
        methods: ['send(String msg)'],
      },
      {
        id: 'impl-email',
        label: 'EmailNotifier',
        sublabel: 'Sends SMTP Email',
        kind: 'child',
        color: '#F4A972',
        position: [-1.95, -1.05, 0],
        properties: ['String email'],
        methods: ['send() -> SMTP'],
      },
      {
        id: 'impl-sms',
        label: 'SmsNotifier',
        sublabel: 'Sends Mobile SMS',
        kind: 'child',
        color: '#DC8461',
        position: [0, -1.35, 0.3],
        properties: ['String phone'],
        methods: ['send() -> SMS'],
      },
      {
        id: 'impl-push',
        label: 'PushNotifier',
        sublabel: 'Sends App Alert',
        kind: 'child',
        color: '#E69A64',
        position: [1.95, -1.05, 0],
        properties: ['String deviceId'],
        methods: ['send() -> Push'],
      },
    ],
    edges: [
      { from: 'iface-notifier', to: 'impl-email', label: 'send()', animatedPacket: true },
      { from: 'iface-notifier', to: 'impl-sms', label: 'send()', animatedPacket: true },
      { from: 'iface-notifier', to: 'impl-push', label: 'send()', animatedPacket: true },
    ],
    stages: [
      {
        stageIndex: 0,
        label: 'Stage 1: Single Interface Contract',
        narration:
          'Your code calls `notifier.send(msg)` on one common Notifier interface without worrying about details.',
        highlightIds: ['iface-notifier'],
      },
      {
        stageIndex: 1,
        label: 'Stage 2: Runtime Dispatch',
        narration:
          'Java picks the right implementation at runtime: EmailNotifier, SmsNotifier, or PushNotifier.',
        highlightIds: ['impl-email', 'impl-sms', 'impl-push'],
      },
    ],
  },

  database_concepts: {
    sceneType: 'database_concepts',
    title: 'Database Concepts (Tables, Rows & Relationships)',
    summary:
      'Relational and document databases organize entities into tables/collections linked by foreign keys.',
    nodes: [
      {
        id: 'tbl-students',
        label: 'Table: Students',
        sublabel: 'Primary Key: student_id',
        kind: 'table',
        color: '#5C3422',
        position: [-1.7, 0.3, 0],
        properties: ['id (PK)', 'name', 'email'],
        methods: ['SELECT', 'INDEX(email)'],
      },
      {
        id: 'tbl-enrollments',
        label: 'Table: Enrollments',
        sublabel: 'Foreign Key: student_id',
        kind: 'table',
        color: '#F4A972',
        position: [1.7, 0.3, 0],
        properties: ['id (PK)', 'student_id (FK)', 'course_id'],
        methods: ['JOIN Students'],
      },
    ],
    edges: [
      {
        from: 'tbl-students',
        to: 'tbl-enrollments',
        label: '1 : N (student_id)',
        animatedPacket: true,
      },
    ],
    stages: [
      {
        stageIndex: 0,
        label: 'Stage 1: Entities & Primary Keys',
        narration: 'Each row in Students is uniquely identified by its primary key `student_id`.',
        highlightIds: ['tbl-students'],
      },
      {
        stageIndex: 1,
        label: 'Stage 2: Foreign Key Relationship',
        narration:
          'Enrollments references `student_id` to link many courses to one student cleanly.',
        highlightIds: ['tbl-students', 'tbl-enrollments'],
      },
    ],
  },

  computer_networks: {
    sceneType: 'computer_networks',
    title: 'Computer Networks (Devices & Packet Flow)',
    summary:
      'Devices communicate over layered protocols (DNS, TCP/TLS, HTTP) by routing packets across hops.',
    nodes: [
      {
        id: 'dev-client',
        label: 'Client Browser',
        sublabel: '192.168.1.10',
        kind: 'device',
        color: '#F4A972',
        position: [-2.1, 0, 0],
        properties: ['HTTPS Request'],
        methods: ['TLS Handshake'],
      },
      {
        id: 'dev-router',
        label: 'Edge Router / Gateway',
        sublabel: 'NAT & Firewall',
        kind: 'device',
        color: '#5C3422',
        position: [0, 0.9, 0],
        properties: ['Routing Table'],
        methods: ['Forward Packet'],
      },
      {
        id: 'dev-server',
        label: 'API Server',
        sublabel: 'Port 443 (TLS)',
        kind: 'device',
        color: '#DC8461',
        position: [2.1, 0, 0],
        properties: ['JSON Response'],
        methods: ['Handle GET/POST'],
      },
    ],
    edges: [
      { from: 'dev-client', to: 'dev-router', label: 'TCP/TLS', animatedPacket: true },
      { from: 'dev-router', to: 'dev-server', label: 'HTTPS', animatedPacket: true },
    ],
    stages: [
      {
        stageIndex: 0,
        label: 'Stage 1: Client Sends Request',
        narration:
          'The Client establishes a TLS connection and sends an HTTPS packet to the Router.',
        highlightIds: ['dev-client', 'dev-router'],
      },
      {
        stageIndex: 1,
        label: 'Stage 2: Server Processes & Responds',
        narration:
          'The Router forwards the packet to the API Server, which returns a JSON response.',
        highlightIds: ['dev-router', 'dev-server'],
      },
    ],
  },
};

export function resolveSceneTypeForTopic(topicName: string): VisualSceneType {
  const lower = topicName.toLowerCase();
  if (lower.includes('inherit')) return 'java_inheritance';
  if (lower.includes('polymorph')) return 'java_polymorphism';
  if (lower.includes('class') || lower.includes('object') || lower.includes('constructor')) {
    return 'java_classes_objects';
  }
  if (lower.includes('database') || lower.includes('sql') || lower.includes('mongo')) {
    return 'database_concepts';
  }
  if (lower.includes('network') || lower.includes('tcp') || lower.includes('http')) {
    return 'computer_networks';
  }
  if (lower.includes('abstract')) return 'java_polymorphism';
  return 'java_classes_objects';
}

export function buildVisualSceneInstruction(topicName: string): VisualSceneInstruction {
  const sceneType = resolveSceneTypeForTopic(topicName);
  return visualSceneInstructionSchema.parse(SCENE_TEMPLATES[sceneType]);
}
