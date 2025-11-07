import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  DndContext, 
  closestCorners,
  useSensors,
  useSensor,
  PointerSensor,
  TouchSensor
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// 拖拽组件
const SortableItem = ({ todo, index, children }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: todo.id.toString(),
    index
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      {...attributes}
    >
      <span
        {...listeners}
        style={{
          padding: '4px',
          cursor: 'grab',
          marginRight: '8px',
          color: '#999',
          userSelect: 'none'
        }}
      >
        ☰
      </span>
      {children}
    </li>
  );
};

// 动画变体
const todoVariants = {
  hidden: { opacity: 0, x: 20 },
  enter: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 }
};

// 优先级样式
const priorityStyles = {
  high: { backgroundColor: '#ffebee', borderLeft: '4px solid #f44336' },
  medium: { backgroundColor: '#fff8e1', borderLeft: '4px solid #ff9800' },
  low: { backgroundColor: '#e8f5e9', borderLeft: '4px solid #4caf50' }
};

// 深色模式优先级样式
const darkPriorityStyles = {
  high: { backgroundColor: '#3d2c2e', borderLeft: '4px solid #f44336' },
  medium: { backgroundColor: '#3d382e', borderLeft: '4px solid #ff9800' },
  low: { backgroundColor: '#2e3d30', borderLeft: '4px solid #4caf50' }
};

const App = () => {
  // 状态管理
  const [todos, setTodos] = useState(() => {
    try {
      const saved = localStorage.getItem('todos');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error('加载待办项失败:', e);
      return [];
    }
  });
  const [inputText, setInputText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [filter, setFilter] = useState('all');
  const [theme, setTheme] = useState('light');
  const [searchText, setSearchText] = useState('');
  const [priority, setPriority] = useState('medium');

  // 本地存储同步
  useEffect(() => {
    try {
      localStorage.setItem('todos', JSON.stringify(todos));
    } catch (e) {
      console.error('保存待办项失败:', e);
    }
  }, [todos]);

  // 主题样式
  const themeStyles = {
    light: {
      bg: '#ffffff',
      text: '#333333',
      border: '#dddddd',
      card: '#ffffff',
      placeholder: '#999999'
    },
    dark: {
      bg: '#1a1a1a',
      text: '#f0f0f0',
      border: '#444444',
      card: '#2d2d2d',
      placeholder: '#777777'
    }
  };

  // 综合筛选
  const getFilteredTodos = () => {
    return todos
      .filter(todo => 
        todo.text.toLowerCase().includes(searchText.toLowerCase())
      )
      .filter(todo => {
        if (filter === 'all') return true;
        if (filter === 'active') return !todo.completed;
        if (filter === 'completed') return todo.completed;
        return true;
      });
  };

  // 添加待办项
  const handleAddTodo = () => {
    if (!inputText.trim()) return;
    
    const newTodo = {
      id: Date.now(),
      text: inputText,
      completed: false,
      priority: priority
    };
    
    setTodos(prev => [...prev, newTodo]);
    setInputText('');
    setPriority('medium');
  };

  // 切换完成状态
  const handleToggleComplete = (id) => {
    setTodos(prev => 
      prev.map(todo => 
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  };

  // 修改优先级
  const handleChangePriority = (id, newPriority) => {
    setTodos(prev => 
      prev.map(todo => 
        todo.id === id ? { ...todo, priority: newPriority } : todo
      )
    );
  };

  // 删除待办项
  const handleDeleteTodo = (id) => {
    setTodos(prev => prev.filter(todo => todo.id !== id));
    if (editingId === id) {
      setEditingId(null);
    }
  };

  // 编辑功能
  const handleEdit = (todo) => {
    setEditingId(todo.id);
    setEditText(todo.text);
  };

  const handleSaveEdit = (id) => {
    if (!editText.trim()) {
      handleDeleteTodo(id);
    } else {
      setTodos(prev => 
        prev.map(todo => 
          todo.id === id ? { ...todo, text: editText } : todo
        )
      );
      setEditingId(null);
    }
  };

  // 清空已完成
  const handleClearCompleted = () => {
    setTodos(prev => prev.filter(todo => !todo.completed));
  };

  // 拖拽排序处理
  const handleDragEnd = (event) => {
    const { active, over } = event;
    
    if (!over) return;
    if (active.id === over.id) return;

    setTodos(prev => {
      const oldIndex = prev.findIndex(todo => todo.id.toString() === active.id);
      const newIndex = prev.findIndex(todo => todo.id.toString() === over.id);
      
      const reordered = [...prev];
      const [moved] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, moved);
      
      return reordered;
    });
  };

  // 初始化拖拽传感器
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(TouchSensor)
  );

  // 切换主题
  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // 统计数据
  const activeCount = todos.filter(todo => !todo.completed).length;
  const filteredTodos = getFilteredTodos();

  return (
    <div style={{
      maxWidth: '500px',
      margin: '0 auto',
      padding: '20px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      backgroundColor: themeStyles[theme].bg,
      color: themeStyles[theme].text,
      minHeight: '100vh'
    }}>
      {/* 主题切换 */}
      <button
        onClick={toggleTheme}
        style={{
          float: 'right',
          padding: '5px 10px',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          backgroundColor: theme === 'light' ? '#333' : '#fff',
          color: theme === 'light' ? '#fff' : '#333'
        }}
      >
        {theme === 'light' ? '深色模式' : '浅色模式'}
      </button>

      <h1 style={{ textAlign: 'center', clear: 'both' }}>Todo List</h1>

      {/* 搜索框 */}
      <motion.div 
        style={{ marginBottom: '15px' }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="搜索待办项..."
          style={{
            width: '100%',
            padding: '8px',
            border: `1px solid ${themeStyles[theme].border}`,
            borderRadius: '4px',
            backgroundColor: themeStyles[theme].card,
            color: themeStyles[theme].text,
            outline: 'none'
          }}
        />
      </motion.div>

      {/* 添加待办项区域 */}
      <motion.div 
        style={{ marginBottom: '15px', display: 'flex', gap: '10px', alignItems: 'center' }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.1 }}
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="添加新待办项..."
          onKeyDown={(e) => e.key === 'Enter' && handleAddTodo()}
          style={{
            flex: 1,
            padding: '8px',
            border: `1px solid ${themeStyles[theme].border}`,
            borderRadius: '4px',
            backgroundColor: themeStyles[theme].card,
            color: themeStyles[theme].text,
            outline: 'none'
          }}
        />
        
        {/* 优先级选择 */}
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          style={{
            padding: '8px',
            border: `1px solid ${themeStyles[theme].border}`,
            borderRadius: '4px',
            backgroundColor: themeStyles[theme].card,
            color: themeStyles[theme].text
          }}
        >
          <option value="high">高</option>
          <option value="medium">中</option>
          <option value="low">低</option>
        </select>

        <motion.button
          onClick={handleAddTodo}
          style={{
            padding: '8px 16px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
          disabled={!inputText.trim()}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          添加
        </motion.button>
      </motion.div>

      {/* 筛选按钮 */}
      <motion.div 
        style={{ marginBottom: '20px', display: 'flex', gap: '10px', justifyContent: 'center' }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
      >
        {['all', 'active', 'completed'].map(type => (
          <motion.button
            key={type}
            onClick={() => setFilter(type)}
            style={{
              padding: '6px 12px',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              backgroundColor: filter === type ? '#2196F3' : '#90caf9',
              color: 'white'
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {type === 'all' && '全部'}
            {type === 'active' && '未完成'}
            {type === 'completed' && '已完成'}
          </motion.button>
        ))}
      </motion.div>

      {/* 待办列表（带拖拽功能） */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragEnd={handleDragEnd}
        coordinateGetter={sortableKeyboardCoordinates}
      >
        <SortableContext
          items={filteredTodos.map(todo => todo.id.toString())}
          strategy={verticalListSortingStrategy}
        >
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            <AnimatePresence>
              {filteredTodos.map((todo, index) => {
                // 关键修复：根据主题选择正确的优先级样式
                const currentPriorityStyles = theme === 'dark' 
                  ? darkPriorityStyles[todo.priority] 
                  : priorityStyles[todo.priority];

                return (
                  <SortableItem key={todo.id} todo={todo} index={index}>
                    <motion.li
                      variants={todoVariants}
                      initial="hidden"
                      animate="enter"
                      exit="exit"
                      transition={{ duration: 0.2 }}
                      style={{
                        ...currentPriorityStyles,
                        padding: '10px',
                        marginBottom: '8px',
                        border: `1px solid ${themeStyles[theme].border}`,
                        borderRadius: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px'
                      }}
                    >
                      {/* 复选框 */}
                      <motion.input
                        type="checkbox"
                        checked={todo.completed}
                        onChange={() => handleToggleComplete(todo.id)}
                        style={{ width: '18px', height: '18px' }}
                        whileHover={{ scale: 1.1 }}
                      />

                      {/* 待办内容 */}
                      {editingId === todo.id ? (
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveEdit(todo.id);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          style={{
                            flex: 1,
                            padding: '5px',
                            border: '1px solid #2196F3',
                            borderRadius: '4px',
                            backgroundColor: themeStyles[theme].card,
                            color: themeStyles[theme].text
                          }}
                        />
                      ) : (
                        <motion.span
                          style={{
                            flex: 1,
                            textDecoration: todo.completed ? 'line-through' : 'none',
                            color: todo.completed ? '#888' : 'inherit'
                          }}
                          animate={{ 
                            opacity: 1,
                            scale: todo.completed ? 0.98 : 1
                          }}
                          transition={{ duration: 0.2 }}
                        >
                          {todo.text}
                          <span style={{ 
                            marginLeft: '8px', 
                            fontSize: '0.8em',
                            padding: '2px 6px',
                            borderRadius: '10px',
                            backgroundColor: todo.priority === 'high' ? '#f4433633' : 
                                             todo.priority === 'medium' ? '#ff980033' : '#4caf5033',
                            color: todo.priority === 'high' ? '#d32f2f' : 
                                   todo.priority === 'medium' ? '#e65100' : '#388e3c'
                          }}>
                            {todo.priority === 'high' ? '高优先级' : 
                             todo.priority === 'medium' ? '中优先级' : '低优先级'}
                          </span>
                        </motion.span>
                      )}

                      {/* 操作按钮 */}
                      {editingId === todo.id ? (
                        <>
                          <motion.button
                            onClick={() => handleSaveEdit(todo.id)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#4CAF50',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            保存
                          </motion.button>
                          <motion.button
                            onClick={() => setEditingId(null)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#f44336',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            取消
                          </motion.button>
                        </>
                      ) : (
                        <>
                          {/* 优先级修改 */}
                          <select
                            value={todo.priority}
                            onChange={(e) => handleChangePriority(todo.id, e.target.value)}
                            style={{
                              padding: '3px 6px',
                              border: `1px solid ${themeStyles[theme].border}`,
                              borderRadius: '4px',
                              backgroundColor: themeStyles[theme].card,
                              color: themeStyles[theme].text,
                              fontSize: '0.8em'
                            }}
                          >
                            <option value="high">高</option>
                            <option value="medium">中</option>
                            <option value="low">低</option>
                          </select>
                          
                          <motion.button
                            onClick={() => handleEdit(todo)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#ff9800',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            编辑
                          </motion.button>
                          <motion.button
                            onClick={() => handleDeleteTodo(todo.id)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#f44336',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer'
                            }}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            删除
                          </motion.button>
                        </>
                      )}
                    </motion.li>
                  </SortableItem>
                );
              })}
            </AnimatePresence>
          </ul>
        </SortableContext>
      </DndContext>

      {/* 空状态提示 */}
      {filteredTodos.length === 0 && (
        <motion.div
          style={{
            textAlign: 'center',
            padding: '20px',
            color: themeStyles[theme].placeholder
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {filter === 'all' && '暂无待办项，添加一个开始吧~'}
          {filter === 'active' && '没有未完成的待办项，真棒！'}
          {filter === 'completed' && '暂无已完成的待办项'}
        </motion.div>
      )}

      {/* 统计和清空按钮 */}
      {todos.length > 0 && (
        <motion.div 
          style={{
            marginTop: '20px',
            paddingTop: '10px',
            borderTop: `1px solid ${themeStyles[theme].border}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <span>还剩 {activeCount} 项未完成</span>
          <motion.button
            onClick={handleClearCompleted}
            style={{
              padding: '6px 12px',
              backgroundColor: '#78909c',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
            disabled={activeCount === todos.length}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            清空已完成
          </motion.button>
        </motion.div>
      )}
    </div>
  );
};

export default App;